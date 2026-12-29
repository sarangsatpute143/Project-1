import { Link } from "react-router-dom";
import {
  CreditCard,
  Eye,
  FileDown,
  Package,
  RotateCcw,
  ShoppingCart,
  XCircle,
} from "lucide-react";
import type { Order } from "../../types";
import { formatDate, formatOrderCode, money } from "../../utils/format";

export interface OrdersListTabProps {
  orders: Array<Partial<Order>>;
  busyId?: string | null;
  onDownloadInvoice?: (orderId: string) => void;
  onCancelOrder?: (orderId: string) => void;
  onRequestReturn?: (order: Partial<Order>) => void;
  onReorder?: (order: Partial<Order>) => void;
}

/**
 * Customer Orders list tab: displays order summaries, tracking snippet,
 * details/tracking link, PDF invoice download, cancel, return, and buy-again actions.
 */
export default function OrdersListTab({
  orders,
  busyId = null,
  onDownloadInvoice,
  onCancelOrder,
  onRequestReturn,
  onReorder,
}: OrdersListTabProps) {
  if (orders.length === 0) {
    return (
      <section className="sf-card sf-empty">
        <Package size={36} aria-hidden="true" />
        <h2>No orders yet</h2>
        <p className="sf-muted">When you place an order, it will appear here.</p>
        <Link to="/" className="sf-btn sf-btn-primary">
          Start Shopping
        </Link>
      </section>
    );
  }

  return (
    <div className="sf-stack">
      {orders.map((order) => {
        const orderId = String(order._id || order.id || "");
        const status = String(order.status || "");
        const paymentMethod = String(order.paymentMethod || "");
        const isCancellable = ["Pending Payment", "Received"].includes(status);
        const canRetryPayment =
          status === "Pending Payment" &&
          order.paymentStatus !== "Paid" &&
          ["PHONEPE", "GOOGLE_PAY"].includes(paymentMethod);
        const isBusy = busyId === orderId;

        return (
          <article key={orderId} className="sf-card">
            <div className="sf-order-head">
              <div>
                <strong>Order #{formatOrderCode(orderId)}</strong>
                <small className="sf-muted">
                  {order.createdAt ? formatDate(order.createdAt) : ""} •{" "}
                  {order.paymentMethod || "COD"} (
                  {order.paymentStatus || "Pending"})
                </small>
              </div>

              <div className="sf-order-head-right">
                <span className="sf-status-pill">{order.status}</span>
                <strong>{money(order.total ?? 0)}</strong>
              </div>
            </div>

            <ul className="sf-order-items">
              {(order.items || []).map((item, idx) => (
                <li key={item.productId || idx}>
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <span>
                    {money(Number(item.price) * Number(item.quantity))}
                  </span>
                </li>
              ))}
            </ul>

            {order.trackingNumber && (
              <p className="sf-muted">
                Tracking: <strong>{order.carrier}</strong> —{" "}
                <code>{order.trackingNumber}</code>
              </p>
            )}

            <div className="sf-actions-row">
              <Link
                to={`/orders/${encodeURIComponent(orderId)}`}
                className="sf-btn sf-btn-primary"
              >
                {canRetryPayment ? (
                  <>
                    <CreditCard size={15} aria-hidden="true" />
                    Complete Payment
                  </>
                ) : (
                  <>
                    <Eye size={15} aria-hidden="true" />
                    Track &amp; Details
                  </>
                )}
              </Link>

              <button
                type="button"
                className="sf-btn sf-btn-secondary"
                disabled={isBusy}
                onClick={() => onDownloadInvoice?.(orderId)}
              >
                <FileDown size={15} aria-hidden="true" />
                Invoice PDF
              </button>

              {isCancellable && (
                <button
                  type="button"
                  className="sf-btn sf-btn-danger"
                  disabled={isBusy}
                  onClick={() => onCancelOrder?.(orderId)}
                >
                  <XCircle size={15} aria-hidden="true" />
                  Cancel Order
                </button>
              )}

              {status !== "Cancelled" && (
                <button
                  type="button"
                  className="sf-btn sf-btn-secondary"
                  disabled={isBusy}
                  onClick={() => onRequestReturn?.(order)}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  Request Return
                </button>
              )}

              {onReorder && (order.items || []).length > 0 && (
                <button
                  type="button"
                  className="sf-btn sf-btn-secondary"
                  disabled={isBusy}
                  onClick={() => onReorder(order)}
                >
                  <ShoppingCart size={15} aria-hidden="true" />
                  Buy Again
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
