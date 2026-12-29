import { useNavigate } from "react-router-dom";

/**
 * Fallback view shown when a shopper navigates to /checkout with an empty cart.
 */
export default function CheckoutEmptyState() {
  const navigate = useNavigate();

  return (
    <main className="checkout-page">
      <section className="cart-empty-card">
        <h1>Your cart is empty</h1>
        <p>Add some products to your cart before proceeding to checkout.</p>
        <button
          type="button"
          className="checkout-submit-btn"
          onClick={() => navigate("/products")}
        >
          Browse products
        </button>
      </section>
    </main>
  );
}
