import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";

/**
 * Empty state shown on CartPage when no items are in the shopping cart.
 */
export default function CartEmptyState() {
  return (
    <main className="cart-page">
      <section className="cart-empty-card">
        <div className="cart-empty-icon" aria-hidden="true">
          <ShoppingBag size={38} />
        </div>

        <h1>Your cart is empty</h1>
        <p>
          Looks like you haven&apos;t added anything to your cart yet. Explore
          our catalog and find something you love.
        </p>

        <Link to="/products" className="cart-primary-link">
          Explore Products
        </Link>
      </section>
    </main>
  );
}
