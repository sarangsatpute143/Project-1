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
  getWishlist,
  removeFromWishlist,
  toggleWishlist,
} from "../services/api";
import type { Product } from "../types";

export type WishlistEntry = Product | string;

export interface WishlistContextValue {
  savedItems: WishlistEntry[];
  savedIds: Set<string>;
  loading: boolean;
  isSaved: (productId?: string | null) => boolean;
  toggleSaved: (
    product: WishlistEntry,
  ) => Promise<{ saved: boolean; message?: string } | null>;
  removeSaved: (productId: string) => Promise<void>;
  refreshWishlist: () => Promise<WishlistEntry[]>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

const getEntryId = (entry: WishlistEntry | null | undefined): string => {
  if (!entry) return "";
  if (typeof entry === "string") return entry;
  return String(entry._id ?? entry.id ?? "");
};

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [savedItems, setSavedItems] = useState<WishlistEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    function handleLogout() {
      setSavedItems([]);
    }
    window.addEventListener("mh:logout", handleLogout);
    return () => window.removeEventListener("mh:logout", handleLogout);
  }, []);

  const refreshWishlist = useCallback(async () => {
    if (!isAuthenticated) return [];
    setLoading(true);
    try {
      const res = await getWishlist();
      const rawList = Array.isArray(res) ? res : res?.products || [];
      setSavedItems(rawList);
      return rawList;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;

    let isCancelled = false;

    getWishlist()
      .then((res) => {
        if (isCancelled) return;
        const rawList = Array.isArray(res) ? res : res?.products || [];
        setSavedItems(rawList);
      })
      .catch(() => { });

    return () => {
      isCancelled = true;
    };
  }, [isAuthenticated]);

  const savedIds = useMemo(
    () => new Set(savedItems.map((entry) => getEntryId(entry)).filter(Boolean)),
    [savedItems],
  );

  const isSaved = useCallback(
    (productId?: string | null) => savedIds.has(String(productId || "")),
    [savedIds],
  );

  const toggleSaved = useCallback(
    async (product: WishlistEntry) => {
      const productId = getEntryId(product);
      if (!productId) return null;

      const res = await toggleWishlist(productId);
      const currentlySaved = savedIds.has(productId);
      const nextSaved =
        typeof res?.saved === "boolean" ? res.saved : !currentlySaved;

      setSavedItems((prev) => {
        if (nextSaved) {
          if (prev.some((entry) => getEntryId(entry) === productId)) {
            return prev;
          }
          return [product, ...prev];
        }
        return prev.filter((entry) => getEntryId(entry) !== productId);
      });

      return { saved: nextSaved, message: res?.message };
    },
    [savedIds],
  );

  const removeSaved = useCallback(async (productId: string) => {
    const targetId = String(productId || "");
    await removeFromWishlist(targetId);
    setSavedItems((prev) =>
      prev.filter((entry) => getEntryId(entry) !== targetId),
    );
  }, []);

  const value = useMemo<WishlistContextValue>(
    () => ({
      savedItems,
      savedIds,
      loading,
      isSaved,
      toggleSaved,
      removeSaved,
      refreshWishlist,
    }),
    [
      savedItems,
      savedIds,
      loading,
      isSaved,
      toggleSaved,
      removeSaved,
      refreshWishlist,
    ],
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used inside WishlistProvider.");
  }
  return context;
}
