import { useCallback, useEffect, useState } from "react";
import { getProductsPage, type ProductsQueryParams } from "../services/api";
import type { Product } from "../types";
import { cachedFetch, invalidateQueryCache } from "../utils/queryCache";

const PRODUCTS_CACHE_PREFIX = "products:";

/**
 * Loads store products with TTL query caching and optional server-side pagination/limit
 * without flashing sample demo data before the API responds.
 */
export default function useProducts(params?: ProductsQueryParams) {
  const limit = params?.limit;
  const page = params?.page ?? 1;
  const cacheKey = `${PRODUCTS_CACHE_PREFIX}p=${page}:l=${limit ?? "all"}`;

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProducts = useCallback(async () => {
    const res = await cachedFetch(cacheKey, () =>
      getProductsPage({ page, ...(limit ? { limit } : { limit: 100 }) }),
    );
    return res;
  }, [cacheKey, page, limit]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    invalidateQueryCache(PRODUCTS_CACHE_PREFIX);
    try {
      const res = await fetchProducts();
      setProducts(Array.isArray(res?.products) ? res.products : []);
      setTotal(res?.pagination?.total ?? res?.products?.length ?? 0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load products",
      );
    } finally {
      setLoading(false);
    }
  }, [fetchProducts]);

  useEffect(() => {
    let isCancelled = false;

    async function loadInitialProducts() {
      try {
        const res = await fetchProducts();
        if (!isCancelled) {
          setProducts(Array.isArray(res?.products) ? res.products : []);
          setTotal(res?.pagination?.total ?? res?.products?.length ?? 0);
        }
      } catch (err) {
        if (!isCancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load products",
          );
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadInitialProducts();

    return () => {
      isCancelled = true;
    };
  }, [fetchProducts]);

  return {
    products,
    total,
    setProducts,
    loading,
    error,
    reload,
  };
}
