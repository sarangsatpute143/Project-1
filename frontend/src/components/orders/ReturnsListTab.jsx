import { RotateCcw } from "lucide-react";
import { money } from "../../utils/format";

/**
 * Customer Returns & Exchanges tab: lists return request status and refund amounts.
 */
export default function ReturnsListTab({ returns }) {
  if (returns.length === 0) {
    return (
      <section className="sf-card sf-empty">
        <RotateCcw size={34} aria-hidden="true" />
        <h2>No return requests</h2>
        <p className="sf-muted">
          Submitted return or exchange requests will appear here.
        </p>
      </section>
    );
  }

  return (
    <div className="sf-stack">
      {returns.map((ret) => (
        <article key={ret._id || ret.returnNumber} className="sf-card">
          <div className="sf-order-head">
            <div>
              <strong>{ret.returnNumber}</strong>
              <small className="sf-muted">
                Order: {ret.orderNumber || ret.orderId} • {ret.type}
              </small>
            </div>
            <div className="sf-order-head-right">
              <span className="sf-status-pill">{ret.status}</span>
              <strong>{money(ret.refundAmount || 0)}</strong>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
