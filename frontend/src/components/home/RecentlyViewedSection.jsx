import ProductGrid from "../products/ProductGrid";
import { getRecentlyViewedProducts } from "../../utils/recentlyViewed";

/**
 * Renders products the customer recently viewed in this browser.
 */
export default function RecentlyViewedSection({ onAdd }) {
  const recent = getRecentlyViewedProducts().slice(0, 4);
  if (recent.length === 0) return null;

  return (
    <section className="sf-section">
      <div className="sf-section-head">
        <div>
          <h2>Recently Viewed</h2>
          <p className="sf-muted">Pick up where you left off.</p>
        </div>
      </div>

      <ProductGrid products={recent} onAdd={onAdd} />
    </section>
  );
}
