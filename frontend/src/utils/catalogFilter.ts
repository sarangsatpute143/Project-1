import type { Product } from "../types";

export interface CatalogFilterParams {
  search?: string;
  category?: string;
  sort?: string;
  minPrice?: number | string;
  maxPrice?: number | string;
  minRating?: number | string;
  inStock?: boolean | string;
}

/**
 * Pure helper to filter and sort products locally (used in demo/offline fallback).
 */
export function filterAndSortProducts(
  all: Product[] = [],
  params: CatalogFilterParams = {},
): Product[] {
  const safeList = Array.isArray(all) ? all : [];
  const search = String(params.search || "").trim().toLowerCase();
  const category = String(params.category || "").trim();
  const sort = String(params.sort || "featured").trim();

  const minPrice =
    params.minPrice !== undefined && params.minPrice !== ""
      ? Number(params.minPrice)
      : null;
  const maxPrice =
    params.maxPrice !== undefined && params.maxPrice !== ""
      ? Number(params.maxPrice)
      : null;
  const minRating =
    params.minRating !== undefined && params.minRating !== ""
      ? Number(params.minRating)
      : null;
  const onlyInStock =
    params.inStock === true ||
    String(params.inStock || "").toLowerCase() === "true";

  const filtered = safeList.filter((item) => {
    const matchesCat =
      !category ||
      category === "All" ||
      category === "All products" ||
      String(item?.category || "").toLowerCase() === category.toLowerCase();

    const matchesQuery =
      !search ||
      String(item?.name || "").toLowerCase().includes(search) ||
      String(item?.description || "").toLowerCase().includes(search) ||
      String(item?.category || "").toLowerCase().includes(search);

    const price = Number(item?.price || 0);
    const matchesMinPrice =
      minPrice === null || !Number.isFinite(minPrice) || price >= minPrice;
    const matchesMaxPrice =
      maxPrice === null || !Number.isFinite(maxPrice) || price <= maxPrice;
    const matchesRating =
      minRating === null ||
      !Number.isFinite(minRating) ||
      minRating <= 0 ||
      Number(item?.rating || 0) >= minRating;
    const matchesStock = !onlyInStock || Number(item?.stock ?? 0) > 0;

    return (
      matchesCat &&
      matchesQuery &&
      matchesMinPrice &&
      matchesMaxPrice &&
      matchesRating &&
      matchesStock
    );
  });

  const sorted = [...filtered];
  if (sort === "price-low") {
    sorted.sort((a, b) => Number(a?.price || 0) - Number(b?.price || 0));
  } else if (sort === "price-high") {
    sorted.sort((a, b) => Number(b?.price || 0) - Number(a?.price || 0));
  } else if (sort === "rating") {
    sorted.sort((a, b) => Number(b?.rating || 0) - Number(a?.rating || 0));
  } else if (sort === "newest") {
    sorted.sort(
      (a, b) =>
        new Date(b?.createdAt || 0).getTime() -
        new Date(a?.createdAt || 0).getTime(),
    );
  }
  return sorted;
}
