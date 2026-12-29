import { Link } from "react-router-dom";

/**
 * Fallback card rendered when a requested product cannot be found or fails to load.
 */
export default function ProductDetailEmptyState({ error }) {
  return (
    <main className="sf-page sf-center-page">
      <section className="sf-card">
        <h1>Product Not Found</h1>
        <p className="sf-muted">{error || "This item may have been removed."}</p>
        <Link to="/products" className="sf-btn sf-btn-primary">
          Back to Store
        </Link>
      </section>
    </main>
  );
}
