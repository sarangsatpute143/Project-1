import { PackageSearch } from "lucide-react";
import type { Product } from "../../types";
import ProductCard from "./ProductCard";

export interface ProductGridProps {
  products?: Product[];
  onAdd?: (product: Product) => void;
}

/**
 * Responsive grid of ProductCard items with a friendly empty state.
 */
export default function ProductGrid({
  products = [],
  onAdd,
}: ProductGridProps) {
  if (!products || products.length === 0) {
    return (
      <section className="sf-card sf-empty">
        <PackageSearch size={36} aria-hidden="true" />
        <h2>No products found</h2>
        <p className="sf-muted">
          Try clearing your search or choosing another category.
        </p>
      </section>
    );
  }

  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard
          key={product._id || product.id || product.slug}
          product={product}
          onAdd={onAdd}
        />
      ))}
    </div>
  );
}
