import { Award, PackageCheck } from "lucide-react";
import { money } from "../../utils/format";

/**
 * Checkout Section 3: Payment method selection, delivery instructions, coupon, and wallet points.
 */
export default function CheckoutPaymentSection({
  form,
  updateField,
  busy,
  couponInput,
  setCouponInput,
  appliedCoupon,
  couponBusy,
  couponMessage,
  handleApplyCoupon,
  handleRemoveCoupon,
  walletPoints = 0,
  usableWalletPoints = 0,
  useWalletPoints = false,
  onToggleWalletPoints,
}) {
  return (
    <section className="checkout-section">
      <h2>03 — Payment method</h2>
      <p className="checkout-section-desc">
        Choose how you would like to pay.
      </p>

      <div className="checkout-fields">
        <div className="checkout-payment-list">
          <label className="checkout-payment-option">
            <input
              type="radio"
              name="paymentMethod"
              value="COD"
              checked={form.paymentMethod === "COD"}
              onChange={updateField}
              disabled={busy}
            />
            <PackageCheck size={20} aria-hidden="true" />
            <span>
              <strong>Cash on delivery (COD)</strong>
              <br />
              <small>Pay when your order arrives</small>
            </span>
          </label>

          <label className="checkout-payment-option">
            <input
              type="radio"
              name="paymentMethod"
              value="PHONEPE"
              checked={form.paymentMethod === "PHONEPE"}
              onChange={updateField}
              disabled={busy}
            />
            <span className="checkout-pay-glyph is-phonepe" aria-hidden="true">
              P
            </span>
            <span>
              <strong>PhonePe</strong>
              <br />
              <small>Pay securely via UPI, Cards, NetBanking</small>
            </span>
          </label>

          <label className="checkout-payment-option">
            <input
              type="radio"
              name="paymentMethod"
              value="GOOGLE_PAY"
              checked={form.paymentMethod === "GOOGLE_PAY"}
              onChange={updateField}
              disabled={busy}
            />
            <span className="checkout-pay-glyph is-gpay" aria-hidden="true">
              G
            </span>
            <span>
              <strong>Google Pay / Razorpay UPI</strong>
              <br />
              <small>Fast UPI payment via Razorpay</small>
            </span>
          </label>
        </div>

        <label htmlFor="checkout-notes">
          Delivery instructions (optional)
          <textarea
            id="checkout-notes"
            name="notes"
            rows="3"
            value={form.notes}
            onChange={updateField}
            disabled={busy}
            placeholder="Landmark or delivery instructions..."
          />
        </label>

        <div className="checkout-coupon-field">
          <label htmlFor="checkout-coupon">Promo / Coupon Code</label>
          <div className="checkout-coupon-row">
            <input
              id="checkout-coupon"
              type="text"
              value={couponInput}
              onChange={(event) => setCouponInput(event.target.value)}
              placeholder="Enter code (e.g. WELCOME10)"
              disabled={busy || couponBusy || Boolean(appliedCoupon)}
            />
            {appliedCoupon ? (
              <button
                type="button"
                className="checkout-secondary-btn"
                onClick={handleRemoveCoupon}
                disabled={busy}
              >
                Remove
              </button>
            ) : (
              <button
                type="button"
                className="checkout-secondary-btn"
                onClick={handleApplyCoupon}
                disabled={busy || couponBusy || !couponInput.trim()}
              >
                {couponBusy ? "Applying..." : "Apply"}
              </button>
            )}
          </div>
          {couponMessage && (
            <small
              className={`checkout-hint ${appliedCoupon ? "is-ok" : "is-err"}`}
            >
              {couponMessage}
            </small>
          )}
        </div>

        {walletPoints > 0 && usableWalletPoints > 0 && (
          <label className="checkout-payment-option checkout-wallet-option">
            <input
              type="checkbox"
              checked={useWalletPoints}
              onChange={(event) => onToggleWalletPoints?.(event.target.checked)}
              disabled={busy}
            />
            <Award size={20} color="#2563eb" aria-hidden="true" />
            <span>
              <strong>
                Redeem {usableWalletPoints} Loyalty Points (Save{" "}
                {money(usableWalletPoints)})
              </strong>
              <br />
              <small>Available wallet balance: {walletPoints} pts</small>
            </span>
          </label>
        )}
      </div>
    </section>
  );
}
