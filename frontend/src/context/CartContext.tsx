import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./AuthContext";
import {
  addToCart,
  clearCart as clearRemoteCart,
  getCart,
  removeFromCart,
  updateCartItem,
} from "../services/api";
import type { CartItem, Product } from "../types";
import { mergeGuestAndRemoteCart } from "../utils/cartMerge";
import { getCartItemKey } from "../utils/format";

const CART_STORAGE_KEY = "mh_cart";
const GUEST_DIRTY_KEY = "mh_cart_guest";

export interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  total: number;
  syncError: string | null;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (
    product: Product & { variantId?: string; variantSku?: string },
    quantity?: number,
  ) => void;
  changeQuantity: (targetKey: string, delta: number) => void;
  setQuantity: (targetKey: string, targetQty: number) => void;
  removeItem: (targetKey: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readCart(): CartItem[] {
  try {
    const savedCart = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = savedCart ? JSON.parse(savedCart) : [];
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function hasPendingGuestCart(): boolean {
  try {
    return localStorage.getItem(GUEST_DIRTY_KEY) === "1";
  } catch {
    return false;
  }
}

function setPendingGuestCart(dirty: boolean): void {
  try {
    if (dirty) {
      localStorage.setItem(GUEST_DIRTY_KEY, "1");
    } else {
      localStorage.removeItem(GUEST_DIRTY_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

const getProductId = (item: Partial<CartItem> | null | undefined): string =>
  String(item?._id ?? item?.id ?? "");

function matchesCartItem(item: CartItem, targetKey: string): boolean {
  const key = String(targetKey);
  return getCartItemKey(item) === key || getProductId(item) === key;
}

interface RemoteCartEntry {
  productId?: string;
  _id?: string;
  id?: string;
  name?: string;
  price?: number;
  image?: string;
  stock?: number;
  category?: string;
  quantity?: number;
  qty?: number;
  variantId?: string;
  variantSku?: string;
}

function normalizeRemoteItems(remoteItems: RemoteCartEntry[] = []): CartItem[] {
  return remoteItems.map((entry) => ({
    _id: String(entry.productId || entry._id || entry.id || ""),
    name: entry.name || "Product",
    price: Number(entry.price || 0),
    image: entry.image || "",
    stock: entry.stock ?? 99,
    category: entry.category || "",
    qty: Math.max(1, Number(entry.quantity ?? entry.qty ?? 1)),
    ...(entry.variantId ? { variantId: entry.variantId } : {}),
    ...(entry.variantSku ? { variantSku: entry.variantSku } : {}),
  }));
}

function getSyncErrorMessage(err: unknown): string | null {
  if (err && typeof err === "object" && "status" in err && err.status) {
    return err instanceof Error && err.message
      ? err.message
      : "Could not sync cart with server.";
  }
  return null;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<CartItem[]>(readCart);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  useEffect(() => {
    function handleLogout() {
      setItems([]);
      setSyncError(null);
      setPendingGuestCart(false);
    }
    window.addEventListener("mh:logout", handleLogout);
    return () => window.removeEventListener("mh:logout", handleLogout);
  }, []);

  // Synchronize cart on login: merge pending guest items into the server cart
  useEffect(() => {
    if (!isAuthenticated) return;

    let isCancelled = false;

    async function syncCartFromServer() {
      try {
        const data = await getCart();
        if (isCancelled) return;

        const remoteItems = Array.isArray(data?.items)
          ? normalizeRemoteItems(data.items as RemoteCartEntry[])
          : [];
        const localItems = readCart();
        const guestDirty = hasPendingGuestCart();

        if (guestDirty && localItems.length > 0) {
          const { mergedItems, syncInstructions } = mergeGuestAndRemoteCart(
            localItems,
            remoteItems,
          );
          setItems(mergedItems);
          setPendingGuestCart(false);

          await Promise.all(
            syncInstructions.map((step) =>
              step.action === "update"
                ? updateCartItem(step.productId, step.quantity, step.variantId)
                : addToCart(step.productId, step.quantity, step.variantId),
            ),
          );
          setSyncError(null);
          return;
        }

        setPendingGuestCart(false);
        setItems(remoteItems);
        setSyncError(null);
      } catch (err) {
        if (!isCancelled) {
          const msg = getSyncErrorMessage(err);
          if (msg) setSyncError(msg);
        }
      }
    }

    syncCartFromServer();

    return () => {
      isCancelled = true;
    };
  }, [isAuthenticated]);

  const addItem = useCallback(
    (
      product: Product & { variantId?: string; variantSku?: string },
      quantity = 1,
    ) => {
      if (!product) return;

      const productId = getProductId(product);
      const itemKey = getCartItemKey(product);
      const stock = product.stock != null ? Number(product.stock) : 99;
      const addQty = Math.max(1, Number(quantity) || 1);

      if (stock <= 0) {
        throw new Error("This product is currently out of stock.");
      }

      setItems((currentItems) => {
        const existingItem = currentItems.find(
          (item) => getCartItemKey(item) === itemKey,
        );

        if (existingItem) {
          return currentItems.map((item) => {
            if (getCartItemKey(item) !== itemKey) return item;
            return {
              ...item,
              qty: Math.min((item.qty || 1) + addQty, stock),
            };
          });
        }

        return [...currentItems, { ...product, qty: Math.min(addQty, stock) }];
      });

      if (isAuthenticated && productId) {
        setSyncError(null);
        addToCart(productId, addQty, product.variantId || null).catch((err) => {
          const msg = getSyncErrorMessage(err);
          if (msg) setSyncError(msg);
        });
      } else {
        setPendingGuestCart(true);
      }
    },
    [isAuthenticated],
  );

  const removeItem = useCallback(
    (targetKey: string) => {
      const targetItem = items.find((item) => matchesCartItem(item, targetKey));
      setItems((currentItems) =>
        currentItems.filter((item) => !matchesCartItem(item, targetKey)),
      );

      if (isAuthenticated && targetItem) {
        setSyncError(null);
        removeFromCart(
          getProductId(targetItem),
          targetItem.variantId || null,
        ).catch((err) => {
          const msg = getSyncErrorMessage(err);
          if (msg) setSyncError(msg);
        });
      } else {
        setPendingGuestCart(true);
      }
    },
    [items, isAuthenticated],
  );

  const changeQuantity = useCallback(
    (targetKey: string, delta: number) => {
      const currentItem = items.find((item) =>
        matchesCartItem(item, targetKey),
      );
      if (!currentItem) return;

      const stock = currentItem.stock != null ? Number(currentItem.stock) : 99;
      const nextQty = Math.max(
        0,
        Math.min((currentItem.qty || 1) + delta, stock),
      );

      setItems((currentItems) =>
        currentItems
          .map((item) =>
            matchesCartItem(item, targetKey) ? { ...item, qty: nextQty } : item,
          )
          .filter((item) => item.qty > 0),
      );

      if (isAuthenticated) {
        setSyncError(null);
        const productId = getProductId(currentItem);
        const variantId = currentItem.variantId || null;
        const syncCall =
          nextQty <= 0
            ? removeFromCart(productId, variantId)
            : updateCartItem(productId, nextQty, variantId);
        syncCall.catch((err) => {
          const msg = getSyncErrorMessage(err);
          if (msg) setSyncError(msg);
        });
      } else {
        setPendingGuestCart(true);
      }
    },
    [items, isAuthenticated],
  );

  const setQuantity = useCallback(
    (targetKey: string, targetQty: number) => {
      const parsedQty = Math.max(0, Number(targetQty) || 0);
      if (parsedQty === 0) {
        removeItem(targetKey);
        return;
      }

      const currentItem = items.find((item) =>
        matchesCartItem(item, targetKey),
      );
      const stock = currentItem?.stock != null ? Number(currentItem.stock) : 99;
      const clampedQty = Math.min(parsedQty, stock);

      setItems((currentItems) =>
        currentItems.map((item) =>
          matchesCartItem(item, targetKey)
            ? { ...item, qty: clampedQty }
            : item,
        ),
      );

      if (isAuthenticated && currentItem) {
        setSyncError(null);
        updateCartItem(
          getProductId(currentItem),
          clampedQty,
          currentItem.variantId || null,
        ).catch((err) => {
          const msg = getSyncErrorMessage(err);
          if (msg) setSyncError(msg);
        });
      } else {
        setPendingGuestCart(true);
      }
    },
    [items, isAuthenticated, removeItem],
  );

  const clearCart = useCallback(() => {
    setItems([]);
    setPendingGuestCart(false);

    if (isAuthenticated) {
      setSyncError(null);
      clearRemoteCart().catch((err) => {
        const msg = getSyncErrorMessage(err);
        if (msg) setSyncError(msg);
      });
    }
  }, [isAuthenticated]);

  const count = useMemo(
    () => items.reduce((total, item) => total + (Number(item.qty) || 0), 0),
    [items],
  );

  const subtotal = useMemo(
    () =>
      items.reduce(
        (total, item) =>
          total + (Number(item.price) || 0) * (Number(item.qty) || 0),
        0,
      ),
    [items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count,
      subtotal,
      total: subtotal,
      syncError,
      drawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      changeQuantity,
      setQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      count,
      subtotal,
      syncError,
      drawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      changeQuantity,
      setQuantity,
      removeItem,
      clearCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const cart = useContext(CartContext);
  if (cart === null) {
    throw new Error("useCart must be used inside CartProvider.");
  }
  return cart;
}
