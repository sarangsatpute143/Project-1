import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileDown,
  ShoppingCart,
  Truck,
  XCircle,
} from "lucide-react";
import type { Order } from "../../types";
import { formatDate, formatOrderCode, money } from "../../utils/format";

const FULFILLMENT_STEPS = [
  "Received",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
];

export interface OrderHeaderCardProps {
  order: Order;
  orderId: string;
  busy?: boolean;
  onCompletePayment?: () => void;
  onDownloadInvoice?: () => void;
  onRequestCancel?: () => void;
  onReorder?: () => void;
}

/**
 * Top order summary card: status badge, 5-step progress tracker,
 * courier tracking banner, and primary customer actions.
 */
export default function OrderHeaderCard({
  order,
  orderId,
  busy = false,
  onCompletePayment,
  onDownloadInvoice,
  onRequestCancel,
  onReorder,
}: OrderHeaderCardProps) {
  const currentStepIndex = FULFILLMENT_STEPS.indexOf(order.status);
  const isCancelled = order.status === "Cancelled";
  const isCancellable = ["Pending Payment", "Received"].includes(order.status);
  const canRetryPayment =
    order.status === "Pending Payment" &&
    order.paymentStatus !== "Paid" &&
    ["PHONEPE", "GOOGLE_PAY"].includes(order.paymentMethod);

  return (
    <section className="sf-card">
      <div className="sf-order-head">
        <div>
          <h1>Order #{formatOrderCode(orderId)}</h1>
          <small className="sf-muted">
            Placed on{" "}
            {order.createdAt ? formatDate(order.createdAt) : "Recently"} •{" "}
            {order.paymentMethod || "COD"} ({order.paymentStatus || "Pending"})
            {order.allocatedWarehouse
              ? ` • Hub: ${order.allocatedWarehouse}`
              : ""}
          </small>
        </div>

        <div className="sf-order-head-right">
          <span className="sf-status-pill">{order.status}</span>
          <strong className="sf-price">{money(order.total ?? 0)}</strong>
        </div>
      </div>

      {/* Fulfillment Progress Bar */}
      {!isCancelled && currentStepIndex >= 0 && (
        <ol className="sf-step-tracker" aria-label="Order delivery progress">
          {FULFILLMENT_STEPS.map((step, index) => {
            const reached = index <= currentStepIndex;
            return (
              <li
                key={step}
                className={reached ? "sf-step is-done" : "sf-step"}
              >
                <span className="sf-step-dot" aria-hidden="true">
                  {reached ? <CheckCircle2 size={15} /> : index + 1}
                </span>
                <span className="sf-step-label">{step}</span>
              </li>
            );
          })}
        </ol>
      )}

      {order.status === "Pending Payment" && (
        <p className="sf-alert">
          Waiting for payment confirmation before packing begins.
        </p>
      )}

      {order.trackingNumber && (
        <div className="sf-tracking-banner">
          <Truck size={16} aria-hidden="true" />
          <span>
            Shipped via <strong>{order.carrier || "Partner Courier"}</strong> —{" "}
            Tracking: <code>{order.trackingNumber}</code>
          </span>
          {order.trackingUrl && (
            <a
              href={order.trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sf-link-arrow"
            >
              Track Package
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      )}

      <div className="sf-actions-row">
        {canRetryPayment && onCompletePayment && (
          <button
            type="button"
            className="sf-btn sf-btn-primary"
            disabled={busy}
            onClick={onCompletePayment}
          >
            <CreditCard size={15} aria-hidden="true" />
            {busy ? "Processing..." : "Complete Payment"}
          </button>
        )}

        {onDownloadInvoice && (
          <button
            type="button"
            className="sf-btn sf-btn-secondary"
            disabled={busy}
            onClick={onDownloadInvoice}
          >
            <FileDown size={15} aria-hidden="true" />
            Download Invoice PDF
          </button>
        )}

        {onReorder && (order.items || []).length > 0 && (
          <button
            type="button"
            className="sf-btn sf-btn-secondary"
            disabled={busy}
            onClick={onReorder}
          >
            <ShoppingCart size={15} aria-hidden="true" />
            Buy Again
          </button>
        )}

        {isCancellable && onRequestCancel && (
          <button
            type="button"
            className="sf-btn sf-btn-danger"
            disabled={busy}
            onClick={onRequestCancel}
          >
            <XCircle size={15} aria-hidden="true" />
            Cancel Order
          </button>
        )}
      </div>
    </section>
  );
}
