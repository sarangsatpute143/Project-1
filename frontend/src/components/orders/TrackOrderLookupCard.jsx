import { useState } from "react";
import { PackageSearch } from "lucide-react";

/**
 * Form card allowing guest or signed-in customers to look up an order by ID.
 */
export default function TrackOrderLookupCard({ onTrack }) {
  const [orderIdInput, setOrderIdInput] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const cleaned = orderIdInput.trim().replace(/^#/, "");
    if (cleaned.length < 4) {
      setError("Please enter a valid Order ID (at least 4 characters).");
      return;
    }

    setError("");
    onTrack?.(cleaned);
  }

  return (
    <section className="sf-card">
      <div className="sf-card-title">
        <PackageSearch size={20} aria-hidden="true" />
        <h2>Look Up Your Order</h2>
      </div>

      <p className="sf-muted">
        Enter the Order ID from your confirmation screen or email (for example,{" "}
        <code>MH12345678</code> or the full order ID).
      </p>

      <form className="sf-form" onSubmit={handleSubmit}>
        <label htmlFor="track-order-id">
          Order ID
          <input
            id="track-order-id"
            type="text"
            value={orderIdInput}
            onChange={(event) => setOrderIdInput(event.target.value)}
            placeholder="Enter your Order ID..."
            required
          />
        </label>

        {error && (
          <p role="alert" className="sf-alert">
            {error}
          </p>
        )}

        <div>
          <button type="submit" className="sf-btn sf-btn-primary">
            Track Order
          </button>
        </div>
      </form>
    </section>
  );
}
