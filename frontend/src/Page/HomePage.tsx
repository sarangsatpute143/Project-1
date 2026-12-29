import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import DealsSection from "../components/home/DealsSection";
import RecentlyViewedSection from "../components/home/RecentlyViewedSection";
import CategoryTiles from "../components/products/CategoryTiles";
import ProductGrid from "../components/products/ProductGrid";
import ProductSkeletonGrid from "../components/products/ProductSkeletonGrid";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import usePageTitle from "../hooks/usePageTitle";
import useProducts from "../hooks/useProduct";
import type { Product } from "../types";
import "../css/StorefrontPages.css";

/**
 * Storefront landing page: Category tiles, deals, featured products, and recently viewed items.
 */
export default function HomePage() {
  usePageTitle("");
  const { products, total, loading, error } = useProducts({ limit: 12 });
  const { addItem } = useCart();
  const { showToast } = useToast();

  const dealProducts = products
    .filter((item) => Number(item.compareAt || 0) > Number(item.price || 0))
    .slice(0, 4);
  const dealIds = new Set(
    dealProducts.map((item) => String(item._id || item.id || item.slug || "")),
  );
  const nonDealProducts = products.filter(
    (item) => !dealIds.has(String(item._id || item.id || item.slug || "")),
  );
  const featuredProducts = (
    nonDealProducts.length >= 4 ? nonDealProducts : products
  ).slice(0, 8);

  function handleAddToCart(product: Product) {
    try {
      addItem(product, 1);
      showToast(`${product.name} added to cart.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not add item to cart.",
      );
    }
  }

  return (
    <main className="sf-page">
      <header className="sf-page-head">
        <div>
          <h1>MarketHub Everyday Store</h1>
          <p className="sf-muted">
            Groceries, home essentials, personal care, electronics, and fashion
            delivered fast.
          </p>
        </div>
      </header>

      <section className="sf-section">
        <div className="sf-section-head">
          <div>
            <h2>Shop by Category</h2>
            <p className="sf-muted">Pick a department to explore.</p>
          </div>
          <Link to="/products" className="sf-link-arrow">
            View Full Catalog
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <CategoryTiles />
      </section>

      {!loading && (
        <DealsSection products={dealProducts} onAdd={handleAddToCart} />
      )}

      <section className="sf-section">
        <div className="sf-section-head">
          <div>
            <h2>Featured Products</h2>
            <p className="sf-muted">Popular picks from across MarketHub.</p>
          </div>
          <Link to="/products" className="sf-link-arrow">
            Browse All ({total || products.length})
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {error && (
          <p role="alert" className="sf-alert">
            {error}
          </p>
        )}

        {loading ? (
          <ProductSkeletonGrid count={8} />
        ) : (
          <ProductGrid products={featuredProducts} onAdd={handleAddToCart} />
        )}
      </section>

      <RecentlyViewedSection onAdd={handleAddToCart} />
    </main>
  );
}
