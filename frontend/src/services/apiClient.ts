import { sampleProducts } from "../data/catalog";
import type { Order, Product } from "../types";

export interface ApiError extends Error {
  status?: number;
  data?: Record<string, unknown>;
}

const env =
  typeof import.meta !== "undefined" && import.meta.env
    ? import.meta.env
    : ({} as Record<string, string | undefined>);

export const API_URL = env.VITE_API_URL || "http://localhost:5000/api";
export const DEMO_MODE = (env.VITE_DEMO_CLIENT ?? "true") === "true";

/**
 * Convert a plain object into a URL query string (skipping empty values).
 */
export function toQueryString(
  params: Record<string, unknown> = {},
): string {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.append(key, String(value));
    }
  }
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

/**
 * Shared fetch wrapper that attaches auth headers and normalizes API errors.
 */
export async function request<T = Record<string, unknown>>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token =
    typeof localStorage !== "undefined"
      ? localStorage.getItem("mh_token")
      : null;
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(!isFormData && { "Content-Type": "application/json" }),
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = (await response.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;

  if (!response.ok) {
    if (response.status === 401 && token && typeof window !== "undefined") {
      window.dispatchEvent(new Event("mh:unauthorized"));
    }
    const error: ApiError = new Error(
      typeof data.message === "string" && data.message
        ? data.message
        : "Something went wrong. Please try again",
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data as T;
}

export function post<T = Record<string, unknown>>(
  path: string,
  data?: unknown,
): Promise<T> {
  return request<T>(path, {
    method: "POST",
    body: data !== undefined ? JSON.stringify(data) : undefined,
  });
}

export function put<T = Record<string, unknown>>(
  path: string,
  data?: unknown,
): Promise<T> {
  return request<T>(path, {
    method: "PUT",
    body: data !== undefined ? JSON.stringify(data) : undefined,
  });
}

export function patch<T = Record<string, unknown>>(
  path: string,
  data?: unknown,
): Promise<T> {
  return request<T>(path, {
    method: "PATCH",
    body: data !== undefined ? JSON.stringify(data) : undefined,
  });
}

export function del<T = Record<string, unknown>>(
  path: string,
  data?: unknown,
): Promise<T> {
  return request<T>(path, {
    method: "DELETE",
    ...(data !== undefined && { body: JSON.stringify(data) }),
  });
}

/* ==========================================================================
   LOCAL STORAGE & DEMO MODE FALLBACKS
   ========================================================================== */

export function getLocalProduct(): Product[] {
  try {
    return (
      JSON.parse(
        localStorage.getItem("mh_products") ||
          localStorage.getItem("mh_product") ||
          "null",
      ) || (sampleProducts as Product[])
    );
  } catch {
    return sampleProducts as Product[];
  }
}
export const getLocalProducts = getLocalProduct;

export function getLocalOrders(): Order[] {
  try {
    return JSON.parse(localStorage.getItem("mh_orders") || "[]") as Order[];
  } catch {
    return [];
  }
}

export function getLocalCart(): Array<{
  productId: string;
  quantity: number;
  variantId?: string | null;
}> {
  try {
    return JSON.parse(localStorage.getItem("mh_cart") || "[]");
  } catch {
    return [];
  }
}

export function saveLocalCart(items: unknown[]): void {
  localStorage.setItem("mh_cart", JSON.stringify(items));
}

export function getLocalWishlist(): string[] {
  try {
    return JSON.parse(localStorage.getItem("mh_wishlist") || "[]") as string[];
  } catch {
    return [];
  }
}

export function saveLocalWishlist(items: unknown[]): void {
  localStorage.setItem("mh_wishlist", JSON.stringify(items));
}
