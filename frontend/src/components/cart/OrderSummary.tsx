import { Link } from "react-router-dom";
import { ArrowRight, LockKeyhole, ShieldCheck, Truck } from "lucide-react";
import type { CartItem, ShippingRate, TaxInfo } from "../../types";
import { calculateDelivery, money } from "../../utils/format";

export interface OrderSummaryProps {
  items?: CartItem[];
  checkout?: boolean;
  discount?: number;
  walletDiscount?: number;
  couponCode?: string;
  taxInfo?: TaxInfo | null;
  selectedRate?: Partial<ShippingRate> | null;
  formId?: string;
}

/**
 * Reusable Order Summary card for CartPage and CheckoutPage.
 */
export default function OrderSummary({
  items = [],
  checkout = false,
  discount = 0,
  walletDiscount = 0,
  couponCode = "",
  taxInfo = null,
  selectedRate = null,
  formId,
}: OrderSummaryProps) {
  const safeItems = Array.isArray(items) ? items : [];
  const subtotal = safeItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * (Number(item.qty) || 1),
    0,
  );
  const safeDiscount = Math.min(Number(discount || 0), subtotal);
  const safeWalletDiscount = Math.min(
    Number(walletDiscount || 0),
    Math.max(0, subtotal - safeDiscount),
  );
  const delivery = calculateDelivery(subtotal);
  const total =
    Math.max(0, subtotal - safeDiscount - safeWalletDiscount) + delivery;

  const freeDeliveryThreshold = 999;
  const progressPercent = Math.min(
    100,
    Math.round((subtotal / freeDeliveryThreshold) * 100),
  );
  const hasFreeDelivery = subtotal >= freeDeliveryThreshold;
  const taxAmount = Number(
    taxInfo?.totalGst ?? taxInfo?.taxAmount ?? taxInfo?.totalTax ?? 0,
  );

  return (
    <section className="summary-card">
      <h2>Order Summary</h2>

      <div className={`summary-delivery-box${hasFreeDelivery ? " is-free" : ""}`}>
        <div className="summary-delivery-head">
          <Truck
            size={18}
            color={hasFreeDelivery ? "#16a34a" : "#0c831f"}
            aria-hidden="true"
          />
          <span>
            {hasFreeDelivery
              ? "You unlocked FREE delivery!"
              : `Add ${money(freeDeliveryThreshold - subtotal)} more for Free Delivery`}
          </span>
        </div>

        <div className="summary-progress-track">
          <div
            className="summary-progress-bar"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="summary-lines">
        <div className="summary-row">
          <span>Subtotal</span>
          <span className="summary-value">{money(subtotal)}</span>
        </div>

        {safeDiscount > 0 && (
          <div className="summary-row is-discount">
            <span>Coupon ({couponCode || "Applied"})</span>
            <span>-{money(safeDiscount)}</span>
          </div>
        )}

        {safeWalletDiscount > 0 && (
          <div className="summary-row is-discount">
            <span>Loyalty Wallet</span>
            <span>-{money(safeWalletDiscount)}</span>
          </div>
        )}

        <div className="summary-row">
          <span>
            Standard Delivery
            {selectedRate?.provider ? ` (${selectedRate.provider})` : ""}
          </span>
          <span className={`summary-value${delivery === 0 ? " is-free" : ""}`}>
            {delivery === 0 ? "FREE" : money(delivery)}
          </span>
        </div>

        {selectedRate?.amount !== undefined && (
          <div className="summary-row">
            <span>Preferred Courier ({selectedRate.provider})</span>
            <span>
              {selectedRate.amount} {selectedRate.currency || "INR"} (Quote)
            </span>
          </div>
        )}

        {taxAmount > 0 && (
          <div className="summary-row is-tax">
            <span>
              Included GST ({taxInfo?.isInterstate ? "IGST" : "CGST + SGST"})
            </span>
            <span>{money(taxAmount)}</span>
          </div>
        )}

        <div className="summary-divider" />

        <div className="summary-total">
          <span>Total</span>
          <strong>{money(total)}</strong>
        </div>
      </div>

      <div className="summary-cta-wrap">
        {checkout ? (
          <button type="submit" form={formId} className="summary-cta-btn">
            <LockKeyhole size={16} aria-hidden="true" />
            Secure Checkout
          </button>
        ) : (
          <Link to="/checkout" className="summary-cta-btn">
            Proceed to Checkout
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="summary-trust">
        <ShieldCheck size={14} color="#16a34a" aria-hidden="true" />
        <span>Safe &amp; Encrypted Checkout</span>
      </div>
    </section>
  );
}
