import { getLocalProduct } from "../services/apiClient";
import type { Order, Product } from "../types";

/**
 * Adds items from a previous order back into the cart and opens the cart drawer,
 * preserving or hydrating product image and category metadata.
 */
export function reorderOrderItems(
  order: Partial<Order> | null | undefined,
  addItem: (
    product: Product & { variantId?: string; variantSku?: string },
    quantity?: number,
  ) => void,
  showToast?: (message: string) => void,
  openDrawer?: () => void,
): number {
  const items = Array.isArray(order?.items) ? order.items : [];
  const localCatalog = getLocalProduct();
  let addedCount = 0;

  for (const item of items) {
    const productId = String(item.productId || "");
    if (!productId) continue;

    const matchedProduct = localCatalog.find(
      (p) => String(p._id || p.id) === productId,
    );

    try {
      addItem(
        {
          _id: productId,
          name: item.name || matchedProduct?.name || "Product",
          category: item.category || matchedProduct?.category || "",
          image:
            item.image ||
            matchedProduct?.image ||
            matchedProduct?.images?.[0] ||
            "",
          price: Number(item.price || matchedProduct?.price || 0),
          stock: matchedProduct?.stock ?? 99,
          ...(item.variantId ? { variantId: item.variantId } : {}),
          ...(item.variantSku ? { variantSku: item.variantSku } : {}),
        },
        Math.max(1, Number(item.quantity || 1)),
      );
      addedCount += 1;
    } catch {
      // Skip items that cannot be re-added (e.g., unavailable stock)
    }
  }

  if (addedCount > 0) {
    showToast?.(
      `Added ${addedCount} ${addedCount === 1 ? "item" : "items"} to your cart.`,
    );
    openDrawer?.();
  } else {
    showToast?.("No items from this order could be added to cart.");
  }

  return addedCount;
}
