import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { Product } from "../../types";
import ProductGrid from "../products/ProductGrid";

export interface DealsSectionProps {
  products?: Product[];
  onAdd?: (product: Product) => void;
}

/**
 * Displays discounted deals (`compareAt > price`) on the storefront landing page.
 */
export default function DealsSection({
  products = [],
  onAdd,
}: DealsSectionProps) {
  const deals = products
    .filter((item) => Number(item.compareAt || 0) > Number(item.price || 0))
    .slice(0, 4);

  if (deals.length === 0) return null;

  return (
    <section id="deals" className="sf-section">
      <div className="sf-section-head">
        <div>
          <h2>Today&apos;s Deals</h2>
          <p className="sf-muted">Limited-time savings across popular picks.</p>
        </div>
        <Link to="/products?sort=price-low" className="sf-link-arrow">
          Shop Deals
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>

      <ProductGrid products={deals} onAdd={onAdd} />
    </section>
  );
}
