import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  FileDown,
  Loader2,
  Package,
  ShoppingBag,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import usePageTitle from "../hooks/usePageTitle";
import { downloadInvoice, verifyPhonePePayment } from "../services/api";
import { downloadBlobFile, formatOrderCode, money } from "../utils/format";
import "../css/StorefrontPages.css";
import "../css/OrdersProfile.css";

/**
 * Confirmation page shown after placing an order (or returning from PhonePe).
 */
export default function OrderSuccessPage() {
  usePageTitle("Order Confirmation");
  const { state } = useLocation();
  const [searchParams] = useSearchParams();
  const { clearCart } = useCart();
  const { showToast } = useToast();

  const queryOrderId = searchParams.get("orderId") || "";
  const orderId = state?.orderId || state?.order?._id || queryOrderId;
  const paymentMethod =
    state?.paymentMethod ||
    state?.order?.paymentMethod ||
    (queryOrderId ? "PHONEPE" : "COD");

  const [order, setOrder] = useState(state?.order || null);
  const [verifying, setVerifying] = useState(
    Boolean(queryOrderId && !state?.paid),
  );
  const [paymentWarning, setPaymentWarning] = useState("");

  // Verify PhonePe payment status if customer redirected back with ?orderId=...
  useEffect(() => {
    if (!queryOrderId || state?.paid) return;

    let isCancelled = false;

    async function checkPhonePe() {
      try {
        const res = await verifyPhonePePayment(queryOrderId);
        if (isCancelled) return;
        if (res?.order) setOrder(res.order);
        if (res?.paid) {
          clearCart();
        } else {
          setPaymentWarning(
            res?.message || "Payment is still pending confirmation.",
          );
        }
      } catch (err) {
        if (!isCancelled) {
          setPaymentWarning(
            err?.message || "Could not verify PhonePe payment status.",
          );
        }
      } finally {
        if (!isCancelled) {
          setVerifying(false);
        }
      }
    }

    checkPhonePe();

    return () => {
      isCancelled = true;
    };
  }, [queryOrderId, state?.paid, clearCart]);

  async function handleDownloadInvoice() {
    if (!orderId) return;

    try {
      const blob = await downloadInvoice(orderId);
      downloadBlobFile(blob, `Invoice-${String(orderId).slice(-8)}.pdf`);
    } catch (err) {
      showToast(err?.message || "Could not download invoice.");
    }
  }

  return (
    <main className="sf-page sf-center-page">
      <section className="sf-card sf-success-card">
        <span className="sf-success-icon">
          {verifying ? (
            <Loader2 size={38} />
          ) : paymentWarning ? (
            <AlertCircle size={40} />
          ) : (
            <CheckCircle2 size={42} />
          )}
        </span>

        <h1>
          {verifying
            ? "Verifying Payment..."
            : paymentWarning
              ? "Order Pending Payment"
              : "Order Confirmed!"}
        </h1>

        <p className="sf-muted">
          {paymentWarning ||
            "Thank you for shopping with MarketHub. Your order has been received and is being prepared."}
        </p>

        {orderId && (
          <div className="sf-info-strip">
            <div>
              <span>Order ID</span>
              <strong>#{formatOrderCode(orderId)}</strong>
            </div>
            <div>
              <span>Payment</span>
              <strong>{paymentMethod}</strong>
            </div>
            {order?.total !== undefined && (
              <div>
                <span>Total</span>
                <strong>{money(order.total)}</strong>
              </div>
            )}
          </div>
        )}

        <div className="sf-actions-row">
          {orderId && (
            <Link
              to={`/orders/${encodeURIComponent(String(orderId))}`}
              className="sf-btn sf-btn-primary"
            >
              <Package size={16} />
              Track Order
            </Link>
          )}

          {orderId && (
            <button
              type="button"
              className="sf-btn sf-btn-secondary"
              onClick={handleDownloadInvoice}
            >
              <FileDown size={16} />
              Download Invoice
            </button>
          )}

          <Link to="/orders" className="sf-btn sf-btn-secondary">
            View My Orders
          </Link>

          <Link to="/products" className="sf-btn sf-btn-secondary">
            <ShoppingBag size={16} />
            Continue Shopping
          </Link>
        </div>
      </section>
    </main>
  );
}
