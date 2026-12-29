import { Link, useNavigate } from "react-router-dom";
import TrackOrderLookupCard from "../components/orders/TrackOrderLookupCard";
import { useAuth } from "../context/AuthContext";
import usePageTitle from "../hooks/usePageTitle";
import "../css/StorefrontPages.css";

/**
 * Public Guest Order Tracking page (/track-order) redirecting to `/orders/:id`.
 */
export default function TrackOrderPage() {
  usePageTitle(
    "Track Order",
    "Check live shipment status and download invoices for your MarketHub order.",
  );
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <main className="sf-page">
      <div className="sf-page-head">
        <div>
          <h1>Track Your Order</h1>
          <p className="sf-muted">
            View live fulfillment progress, courier tracking links, and invoice
            PDFs.
          </p>
        </div>

        {isAuthenticated && (
          <Link to="/orders" className="sf-btn sf-btn-secondary">
            View All My Orders
          </Link>
        )}
      </div>

      <TrackOrderLookupCard
        onTrack={(orderId) =>
          navigate(`/orders/${encodeURIComponent(orderId)}`)
        }
      />
    </main>
  );
}
