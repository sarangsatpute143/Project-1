import { Link } from "react-router-dom";
import { Package } from "lucide-react";

/**
 * Fallback view shown when an order requires sign-in or could not be loaded.
 */
export default function OrderDetailEmptyState({
  orderId,
  error,
  errorStatus,
  isAuthenticated,
  onRetry,
}) {
  const needsLogin = errorStatus === 401 && !isAuthenticated;

  return (
    <main className="sf-page sf-center-page">
      <section className="sf-card sf-empty">
        <Package size={36} aria-hidden="true" />
        <h1>{needsLogin ? "Sign in required" : "Order unavailable"}</h1>
        <p className="sf-muted">{error || "We could not find that order."}</p>

        <div className="sf-actions-row">
          {needsLogin ? (
            <Link
              to={`/login?redirect=${encodeURIComponent(`/orders/${orderId}`)}`}
              className="sf-btn sf-btn-primary"
            >
              Sign In to View Order
            </Link>
          ) : (
            <button
              type="button"
              className="sf-btn sf-btn-secondary"
              onClick={onRetry}
            >
              Retry
            </button>
          )}

          <Link to="/orders" className="sf-btn sf-btn-secondary">
            Back to Orders
          </Link>
        </div>
      </section>
    </main>
  );
}
