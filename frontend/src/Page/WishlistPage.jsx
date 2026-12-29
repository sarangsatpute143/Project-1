import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Heart } from "lucide-react";
import WishlistItemCard from "../components/products/WishlistItemCard";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { useWishlist } from "../context/WishlistContext";
import usePageTitle from "../hooks/usePageTitle";
import { getProducts } from "../services/api";
import "../css/StorefrontPages.css";
import "../css/OrdersProfile.css";

/**
 * Customer Saved Wishlist page.
 * Resolves ID-only entries lazily only when needed, avoiding unnecessary catalog fetches.
 */
export default function WishlistPage() {
  usePageTitle("Saved Wishlist");
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const { savedItems, loading, removeSaved, refreshWishlist } = useWishlist();
  const [fallbackCatalog, setFallbackCatalog] = useState([]);

  useEffect(() => {
    if (!isAuthenticated) return;
    refreshWishlist().catch((err) => {
      showToast(err?.message || "Could not load wishlist.");
    });
  }, [isAuthenticated, refreshWishlist, showToast]);

  const hasIdOnlyEntries = savedItems.some((entry) => typeof entry === "string");

  useEffect(() => {
    if (!isAuthenticated || !hasIdOnlyEntries) return;

    let isCancelled = false;
    getProducts()
      .then((list) => {
        if (!isCancelled && Array.isArray(list)) {
          setFallbackCatalog(list);
        }
      })
      .catch(() => {});

    return () => {
      isCancelled = true;
    };
  }, [isAuthenticated, hasIdOnlyEntries]);

  if (!isAuthenticated) {
    return <Navigate to="/login?redirect=/wishlist" replace />;
  }

  const resolvedProducts = savedItems
    .map((entry) => {
      if (typeof entry === "string") {
        return (
          fallbackCatalog.find((p) => String(p._id ?? p.id) === entry) || null
        );
      }
      return entry;
    })
    .filter(Boolean);

  async function handleRemove(productId) {
    try {
      await removeSaved(productId);
      showToast("Removed from wishlist.");
    } catch (err) {
      showToast(err?.message || "Could not remove item.");
    }
  }

  async function handleMoveToCart(product) {
    const id = String(product._id ?? product.id);
    try {
      addItem(product, 1);
      await removeSaved(id);
      showToast(`${product.name} moved to cart.`);
    } catch (err) {
      showToast(err?.message || "Could not move item to cart.");
    }
  }

  return (
    <main className="sf-page">
      <div className="sf-page-head">
        <div>
          <h1>My Wishlist</h1>
          <p className="sf-muted">
            {resolvedProducts.length} saved{" "}
            {resolvedProducts.length === 1 ? "item" : "items"}.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="sf-status">Loading wishlist...</p>
      ) : resolvedProducts.length === 0 ? (
        <section className="sf-card sf-empty">
          <Heart size={36} aria-hidden="true" />
          <h2>Your wishlist is empty</h2>
          <p className="sf-muted">
            Save products you love while browsing to quickly find them later.
          </p>
          <Link to="/products" className="sf-btn sf-btn-primary">
            Explore Products
          </Link>
        </section>
      ) : (
        <div className="sf-wishlist-grid">
          {resolvedProducts.map((product) => (
            <WishlistItemCard
              key={String(product._id ?? product.id)}
              product={product}
              onMoveToCart={handleMoveToCart}
              onRemove={handleRemove}
            />
          ))}
        </div>
      )}
    </main>
  );
}
