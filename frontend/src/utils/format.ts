import type { CartItem } from "../types";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** Formats a number as Indian Rupees (e.g. ₹499). */
export function money(value: number | string | null | undefined): string {
  const num = Number(value);
  return inrFormatter.format(Number.isFinite(num) ? num : 0);
}

/** Formats an ISO date string into a readable Indian date (e.g. 24 Dec 2026). */
export function formatDate(value?: string | number | Date | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/** Returns ₹49 delivery fee under ₹999, or ₹0 (free) for orders ₹999+. */
export function calculateDelivery(subtotal: number): number {
  const amount = Number(subtotal || 0);
  if (amount <= 0 || amount >= 999) return 0;
  return 49;
}

/** Sums price * quantity across all cart items. */
export function getCartSubtotal(items: Partial<CartItem>[] = []): number {
  if (!Array.isArray(items)) return 0;
  return items.reduce(
    (total, item) => total + Number(item?.price || 0) * Number(item?.qty || 0),
    0,
  );
}

/** Builds a unique cart row key so different variants of the same product stay separate. */
export function getCartItemKey(
  item: { _id?: string; id?: string; variantId?: string } | null | undefined,
): string {
  const productId = String(item?._id ?? item?.id ?? "");
  return item?.variantId ? `${productId}::${item.variantId}` : productId;
}

/** Counts total item units across the cart. */
export function getCartCount(items: Partial<CartItem>[] = []): number {
  if (!Array.isArray(items)) return 0;
  return items.reduce((total, item) => total + Number(item?.qty || 0), 0);
}

/** Normalizes a 10-digit Indian phone number to +91XXXXXXXXXX for OTP APIs. */
export function formatPhoneWithCountryCode(phone = ""): string {
  const cleaned = String(phone).trim().replace(/\s+/g, "");
  if (/^\d{10}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  return cleaned;
}

/** Formats a short display order code while keeping short prefixed IDs like MH12345678 intact. */
export function formatOrderCode(orderId?: string | number | null): string {
  const clean = String(orderId ?? "").trim();
  if (!clean) return "";
  return clean.length > 12 ? clean.slice(-8) : clean;
}

/** Triggers a browser file download from a Blob and cleans up the object URL. */
export function downloadBlobFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
