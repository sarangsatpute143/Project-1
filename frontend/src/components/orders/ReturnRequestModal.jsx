import useEscapeKey from "../../hooks/useEscapeKey";

const RETURN_REASONS = [
  ["DEFECTIVE_OR_DAMAGED", "Defective or Damaged"],
  ["WRONG_ITEM_RECEIVED", "Wrong Item Received"],
  ["SIZE_OR_FIT_ISSUE", "Size or Fit Issue"],
  ["ITEM_NOT_AS_DESCRIBED", "Item Not as Described"],
  ["CHANGED_MIND", "Changed Mind"],
];

/**
 * Modal dialog allowing customers to submit a Return or Exchange request for an order.
 */
export default function ReturnRequestModal({
  order,
  returnItemIndex,
  setReturnItemIndex,
  returnType,
  setReturnType,
  returnReason,
  setReturnReason,
  returnComment,
  setReturnComment,
  busy,
  onClose,
  onSubmit,
}) {
  useEscapeKey(Boolean(order) && !busy, onClose);

  if (!order) return null;

  const orderId = String(order._id || order.id || "");
  const items = Array.isArray(order.items) ? order.items : [];

  return (
    <div className="sf-modal-overlay">
      <section
        className="sf-card sf-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="return-modal-title"
      >
        <h2 id="return-modal-title">
          Request Return (#{orderId.slice(-8)})
        </h2>

        <form className="sf-form" onSubmit={onSubmit}>
          {items.length > 1 && (
            <label>
              Item to Return
              <select
                value={returnItemIndex}
                onChange={(e) => setReturnItemIndex(e.target.value)}
              >
                <option value="all">All Items ({items.length})</option>
                {items.map((item, idx) => (
                  <option key={item.productId || idx} value={String(idx)}>
                    {item.name} × {item.quantity}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label>
            Request Type
            <select
              value={returnType}
              onChange={(e) => setReturnType(e.target.value)}
            >
              <option value="RETURN">Return &amp; Refund</option>
              <option value="EXCHANGE">Exchange Item</option>
            </select>
          </label>

          <label>
            Reason
            <select
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
            >
              {RETURN_REASONS.map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label>
            Comments (optional)
            <textarea
              rows={3}
              value={returnComment}
              onChange={(e) => setReturnComment(e.target.value)}
              placeholder="Describe the issue..."
            />
          </label>

          <div className="sf-actions-row">
            <button
              type="button"
              className="sf-btn sf-btn-secondary"
              disabled={busy}
              onClick={onClose}
            >
              Close
            </button>
            <button
              type="submit"
              className="sf-btn sf-btn-primary"
              disabled={busy}
            >
              {busy ? "Submitting..." : "Submit Return"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
