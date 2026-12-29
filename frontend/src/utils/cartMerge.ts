import type { CartItem } from "../types";
import { getCartItemKey } from "./format";

export interface CartSyncInstruction {
  action: "add" | "update";
  productId: string;
  quantity: number;
  variantId: string | null;
}

export interface CartMergeResult {
  mergedItems: CartItem[];
  syncInstructions: CartSyncInstruction[];
}

function getProductId(item: Partial<CartItem>): string {
  return String(item._id ?? item.id ?? "");
}

function clampQty(qty: number, stock?: number): number {
  const maxStock = stock != null && Number.isFinite(Number(stock)) ? Number(stock) : 99;
  return Math.max(1, Math.min(Math.floor(qty), Math.max(1, maxStock)));
}

/**
 * Merges a guest shopper's local cart items into the authenticated server cart.
 *
 * - Matching items (same product + variant key) sum their quantities up to available stock.
 * - Distinct guest items are appended and marked with an `"add"` sync instruction.
 * - Items whose quantity changed compared to the remote cart receive an `"update"` instruction.
 */
export function mergeGuestAndRemoteCart(
  guestItems: CartItem[] = [],
  remoteItems: CartItem[] = [],
): CartMergeResult {
  const mergedMap = new Map<string, CartItem>();
  const remoteKeySet = new Set<string>();

  for (const remote of remoteItems) {
    const key = getCartItemKey(remote);
    if (!key) continue;
    remoteKeySet.add(key);
    mergedMap.set(key, {
      ...remote,
      qty: clampQty(Number(remote.qty || 1), remote.stock),
    });
  }

  const syncInstructions: CartSyncInstruction[] = [];

  for (const guest of guestItems) {
    const key = getCartItemKey(guest);
    const productId = getProductId(guest);
    if (!key || !productId) continue;

    const guestQty = Math.max(1, Number(guest.qty || 1));
    const existing = mergedMap.get(key);

    if (existing) {
      const combinedQty = clampQty(
        Number(existing.qty || 1) + guestQty,
        existing.stock ?? guest.stock,
      );
      mergedMap.set(key, {
        ...existing,
        qty: combinedQty,
      });

      if (combinedQty !== Number(existing.qty || 1)) {
        syncInstructions.push({
          action: "update",
          productId,
          quantity: combinedQty,
          variantId: existing.variantId || guest.variantId || null,
        });
      }
    } else {
      const safeQty = clampQty(guestQty, guest.stock);
      mergedMap.set(key, {
        ...guest,
        qty: safeQty,
      });
      syncInstructions.push({
        action: "add",
        productId,
        quantity: safeQty,
        variantId: guest.variantId || null,
      });
    }
  }

  return {
    mergedItems: Array.from(mergedMap.values()),
    syncInstructions,
  };
}
