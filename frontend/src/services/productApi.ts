import type { PaginationMeta, Product, ProductVariant } from "../types";
import {
  filterAndSortProducts as filterLocalProducts,
  type CatalogFilterParams,
} from "../utils/catalogFilter";
import {
  DEMO_MODE,
  del,
  getLocalProduct,
  getLocalWishlist,
  post,
  put,
  request,
  saveLocalWishlist,
  toQueryString,
  type ApiError,
} from "./apiClient";

export interface ProductsQueryParams extends CatalogFilterParams {
  page?: number;
  limit?: number;
  stockStatus?: string;
}

/* ==========================================================================
   PRODUCTS, VARIANTS & REVIEWS (/api/products)
   ========================================================================== */

export async function getProductsPage(
  params: ProductsQueryParams = {},
): Promise<{ products: Product[]; pagination: PaginationMeta }> {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Number(params.limit) || 10);

  try {
    const query = toQueryString({ ...params, page, limit });
    const data = await request<
      Product[] | { products?: Product[]; pagination?: PaginationMeta }
    >(`/products${query}`);
    const products = Array.isArray(data) ? data : data.products || [];
    const pagination =
      (!Array.isArray(data) && data.pagination) || {
        total: products.length,
        page,
        pages: Math.max(1, Math.ceil(products.length / limit)),
        limit,
      };
    return { products, pagination };
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    const filtered = filterLocalProducts(getLocalProduct(), params);
    const start = (page - 1) * limit;
    return {
      products: filtered.slice(start, start + limit),
      pagination: {
        total: filtered.length,
        page,
        pages: Math.max(1, Math.ceil(filtered.length / limit)),
        limit,
      },
    };
  }
}

export async function getProducts(
  params: ProductsQueryParams = {},
): Promise<Product[]> {
  try {
    const query = toQueryString({ ...params });
    const data = await request<Product[] | { products?: Product[] }>(
      `/products${query}`,
    );
    return Array.isArray(data) ? data : data.products || [];
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    return filterLocalProducts(getLocalProduct(), params);
  }
}

export async function getProduct(id: string): Promise<Product> {
  try {
    const data = await request<Product | { product?: Product }>(
      `/products/${encodeURIComponent(id)}`,
    );
    return (data as { product?: Product }).product || (data as Product);
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    const localProduct = getLocalProduct().find(
      (product) =>
        String(product._id) === String(id) ||
        String(product.id || "") === String(id) ||
        String(product.slug || "") === String(id),
    );
    if (localProduct) return localProduct;
    throw error;
  }
}

export async function addProductVariant(
  productId: string,
  variant: Partial<ProductVariant>,
) {
  return post(`/products/${encodeURIComponent(productId)}/variants`, variant);
}

export async function updateProductVariant(
  productId: string,
  variantId: string,
  variant: Partial<ProductVariant>,
) {
  return put(
    `/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`,
    variant,
  );
}

export async function deleteProductVariant(
  productId: string,
  variantId: string,
) {
  return del(
    `/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`,
  );
}

export async function getProductReviews(productId: string) {
  const data = await request<{ reviews?: unknown[] }>(
    `/products/${encodeURIComponent(productId)}/reviews`,
  );
  return data.reviews || [];
}

export async function createProductReview(
  productId: string,
  review: { rating: number; comment: string },
) {
  return post(`/products/${encodeURIComponent(productId)}/reviews`, review);
}

export async function deleteProductReview(
  productId: string,
  reviewId: string,
) {
  return del<{ message?: string }>(
    `/products/${encodeURIComponent(productId)}/reviews/${encodeURIComponent(reviewId)}`,
  );
}

export async function getAdminReviewsPage(
  params: Record<string, unknown> = {},
) {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Number(params.limit) || 10);
  const query = toQueryString({ ...params, page, limit });
  const data = await request<{
    reviews?: unknown[];
    total?: number;
    page?: number;
    pages?: number;
    limit?: number;
  }>(`/products/reviews/admin${query}`);

  const reviews = Array.isArray(data.reviews) ? data.reviews : [];
  return {
    reviews,
    total: data.total ?? reviews.length,
    page: data.page ?? page,
    pages: data.pages ?? (Math.ceil((data.total ?? reviews.length) / limit) || 1),
    limit: data.limit ?? limit,
  };
}

/* ==========================================================================
   WISHLIST (/api/wishlist)
   ========================================================================== */

export async function getWishlist(): Promise<{
  products?: Array<Product | string>;
}> {
  try {
    const data = await request<{
      wishlist?: { products?: Array<Product | string> };
      products?: Array<Product | string>;
    }>("/wishlist");
    return data.wishlist || data;
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    return { products: getLocalWishlist() };
  }
}

export async function toggleWishlist(
  productId: string,
): Promise<{ saved?: boolean; message?: string; wishlist?: string[] }> {
  try {
    return await post<{ saved?: boolean; message?: string }>(
      "/wishlist/toggle",
      { productId },
    );
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    let list = getLocalWishlist();
    const exists = list.includes(productId);
    if (exists) {
      list = list.filter((id) => id !== productId);
    } else {
      list.push(productId);
    }
    saveLocalWishlist(list);
    return { wishlist: list, saved: !exists };
  }
}

export async function removeFromWishlist(productId: string) {
  try {
    return await del(`/wishlist/${encodeURIComponent(productId)}`);
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    const list = getLocalWishlist().filter((id) => id !== productId);
    saveLocalWishlist(list);
    return { wishlist: list };
  }
}
