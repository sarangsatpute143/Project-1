import type { Product } from "../types";

const RECENT_KEY = "mh_recent_products";
const MAX_RECENT = 6;

/**
 * Reads recently viewed product snapshots from localStorage safely.
 */
export function getRecentlyViewedProducts(): Product[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Records a viewed product at the front of the recently viewed list (deduplicated, capped at 6).
 */
export function recordRecentlyViewedProduct(product?: Product | null): Product[] {
  if (!product || typeof localStorage === "undefined") return [];
  const productId = String(product._id || product.id || "");
  if (!productId) return getRecentlyViewedProducts();

  const snapshot: Product = {
    _id: productId,
    slug: product.slug,
    name: product.name,
    category: product.category,
    price: Number(product.price || 0),
    compareAt: Number(product.compareAt || 0),
    rating: product.rating,
    reviews: product.reviews,
    badge: product.badge,
    stock: product.stock,
    image: product.image || product.images?.[0] || "",
  };

  const current = getRecentlyViewedProducts().filter(
    (entry) => String(entry._id || entry.id || "") !== productId,
  );
  const next = [snapshot, ...current].slice(0, MAX_RECENT);

  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors cleanly
  }

  return next;
}
