import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getProductsPage } from "../services/api";
import type { PaginationMeta, Product } from "../types";
import useDebounce from "./useDebounce";

const PAGE_LIMIT = 12;

/**
 * Synchronizes storefront catalog filters and pagination with the URL query string
 * without dropping keystrokes on controlled text/number inputs.
 */
export default function useCatalogQuery() {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlSearch = searchParams.get("search") || "";
  const urlMinPrice = searchParams.get("minPrice") || "";
  const urlMaxPrice = searchParams.get("maxPrice") || "";
  const category = searchParams.get("category") || "All products";
  const sort = searchParams.get("sort") || "featured";
  const minRating = searchParams.get("minRating") || "";
  const inStock = searchParams.get("inStock") === "true";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  // Local immediate input state prevents React Router searchParams races while typing
  const [query, setQuery] = useState(urlSearch);
  const [minPrice, setMinPrice] = useState(urlMinPrice);
  const [maxPrice, setMaxPrice] = useState(urlMaxPrice);

  const prevUrlSyncRef = useRef({
    search: urlSearch,
    minPrice: urlMinPrice,
    maxPrice: urlMaxPrice,
  });

  // Sync external URL changes (e.g. header search or browser Back/Forward) into inputs
  useEffect(() => {
    if (prevUrlSyncRef.current.search !== urlSearch) {
      prevUrlSyncRef.current.search = urlSearch;
      setQuery(urlSearch);
    }
    if (prevUrlSyncRef.current.minPrice !== urlMinPrice) {
      prevUrlSyncRef.current.minPrice = urlMinPrice;
      setMinPrice(urlMinPrice);
    }
    if (prevUrlSyncRef.current.maxPrice !== urlMaxPrice) {
      prevUrlSyncRef.current.maxPrice = urlMaxPrice;
      setMaxPrice(urlMaxPrice);
    }
  }, [urlSearch, urlMinPrice, urlMaxPrice]);

  const debouncedQuery = useDebounce(query, 250);
  const debouncedMinPrice = useDebounce(minPrice, 250);
  const debouncedMaxPrice = useDebounce(maxPrice, 250);

  // Push debounced input changes back to URL query params functionally
  useEffect(() => {
    if (
      debouncedQuery === urlSearch &&
      debouncedMinPrice === urlMinPrice &&
      debouncedMaxPrice === urlMaxPrice
    ) {
      return;
    }

    prevUrlSyncRef.current = {
      search: debouncedQuery,
      minPrice: debouncedMinPrice,
      maxPrice: debouncedMaxPrice,
    };

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (debouncedQuery) next.set("search", debouncedQuery);
        else next.delete("search");

        if (debouncedMinPrice) next.set("minPrice", debouncedMinPrice);
        else next.delete("minPrice");

        if (debouncedMaxPrice) next.set("maxPrice", debouncedMaxPrice);
        else next.delete("maxPrice");

        next.delete("page");
        return next;
      },
      { replace: true },
    );
  }, [
    debouncedQuery,
    debouncedMinPrice,
    debouncedMaxPrice,
    urlSearch,
    urlMinPrice,
    urlMaxPrice,
    setSearchParams,
  ]);

  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    pages: 1,
    limit: PAGE_LIMIT,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    async function loadCatalogPage() {
      try {
        setLoading(true);
        setError("");

        const apiCategory =
          category === "All products" || category === "All" ? "" : category;

        const { products: items, pagination: meta } = await getProductsPage({
          page,
          limit: PAGE_LIMIT,
          category: apiCategory,
          search: debouncedQuery.trim(),
          sort,
          minPrice: debouncedMinPrice,
          maxPrice: debouncedMaxPrice,
          minRating,
          ...(inStock && { inStock: "true" }),
        });

        if (isCancelled) return;
        setProducts(Array.isArray(items) ? items : []);
        setPagination(
          meta || {
            total: items.length,
            page,
            pages: 1,
            limit: PAGE_LIMIT,
          },
        );
      } catch (err) {
        if (!isCancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load products.",
          );
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadCatalogPage();

    return () => {
      isCancelled = true;
    };
  }, [
    page,
    category,
    debouncedQuery,
    sort,
    debouncedMinPrice,
    debouncedMaxPrice,
    minRating,
    inStock,
    reloadKey,
  ]);

  const updateFilterParam = useCallback(
    (key: string, value: string | number, defaultValue = "") => {
      const strValue = String(value ?? "");
      if (key === "search") {
        setQuery(strValue);
        return;
      }
      if (key === "minPrice") {
        setMinPrice(strValue);
        return;
      }
      if (key === "maxPrice") {
        setMaxPrice(strValue);
        return;
      }

      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (!strValue || strValue === defaultValue) {
            next.delete(key);
          } else {
            next.set(key, strValue);
          }
          if (key !== "page") {
            next.delete("page");
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const hasActiveFilters = Boolean(
    query ||
      category !== "All products" ||
      sort !== "featured" ||
      minPrice ||
      maxPrice ||
      minRating ||
      inStock,
  );

  const resetFilters = useCallback(() => {
    prevUrlSyncRef.current = { search: "", minPrice: "", maxPrice: "" };
    setQuery("");
    setMinPrice("");
    setMaxPrice("");
    setSearchParams({}, { replace: true });
  }, [setSearchParams]);

  const retry = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  return {
    query,
    category,
    sort,
    minPrice,
    maxPrice,
    minRating,
    inStock,
    products,
    pagination,
    loading,
    error,
    hasActiveFilters,
    updateFilterParam,
    resetFilters,
    retry,
  };
}
