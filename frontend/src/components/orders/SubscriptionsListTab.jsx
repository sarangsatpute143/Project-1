import { Package, Pause, Play, XCircle } from "lucide-react";
import { formatDate } from "../../utils/format";

/**
 * Customer Subscriptions tab: displays active/paused subscriptions with Pause, Resume, Cancel buttons.
 */
export default function SubscriptionsListTab({
  subscriptions,
  busyId,
  onAction,
}) {
  if (subscriptions.length === 0) {
    return (
      <section className="sf-card sf-empty">
        <Package size={34} aria-hidden="true" />
        <h2>No active subscriptions</h2>
        <p className="sf-muted">
          Recurring deliveries you set up will appear here.
        </p>
      </section>
    );
  }

  return (
    <div className="sf-stack">
      {subscriptions.map((sub) => {
        const subId = String(sub._id || sub.id || "");
        const isBusy = busyId === subId;

        return (
          <article key={subId} className="sf-card">
            <div className="sf-order-head">
              <div>
                <strong>{sub.productName}</strong>
                <small className="sf-muted">
                  {sub.frequency} • Qty {sub.quantity} • Next bill:{" "}
                  {sub.nextBillingDate ? formatDate(sub.nextBillingDate) : "—"}
                </small>
              </div>
              <span className="sf-status-pill">{sub.status}</span>
            </div>

            <div className="sf-actions-row">
              {sub.status === "ACTIVE" && (
                <button
                  type="button"
                  className="sf-btn sf-btn-secondary"
                  disabled={isBusy}
                  onClick={() => onAction(subId, "pause")}
                >
                  <Pause size={15} aria-hidden="true" />
                  Pause
                </button>
              )}
              {sub.status === "PAUSED" && (
                <button
                  type="button"
                  className="sf-btn sf-btn-primary"
                  disabled={isBusy}
                  onClick={() => onAction(subId, "resume")}
                >
                  <Play size={15} aria-hidden="true" />
                  Resume
                </button>
              )}
              {sub.status !== "CANCELLED" && (
                <button
                  type="button"
                  className="sf-btn sf-btn-danger"
                  disabled={isBusy}
                  onClick={() => onAction(subId, "cancel")}
                >
                  <XCircle size={15} aria-hidden="true" />
                  Cancel
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
