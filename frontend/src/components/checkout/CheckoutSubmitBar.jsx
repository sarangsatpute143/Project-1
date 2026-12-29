import { ArrowRight } from "lucide-react";
import { money } from "../../utils/format";

/**
 * Bottom checkout bar showing payable total, delivery hint, and primary submit button.
 */
export default function CheckoutSubmitBar({
  total,
  delivery,
  paymentMethod,
  busy,
}) {
  return (
    <div className="checkout-submit-bar">
      <div>
        <span className="checkout-total-label">Total to pay: </span>
        <strong className="checkout-total-amount">{money(total)}</strong>
        <br />
        <small className="checkout-hint">
          {delivery === 0
            ? "Free delivery unlocked"
            : `Includes ${money(delivery)} delivery`}
        </small>
      </div>

      <button type="submit" className="checkout-submit-btn" disabled={busy}>
        {busy
          ? "Processing..."
          : paymentMethod === "COD"
            ? "Place Order"
            : "Continue to Payment"}
        <ArrowRight size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
