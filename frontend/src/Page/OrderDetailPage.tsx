import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import ConfirmModal from "../components/common/ConfirmModal";
import OrderDetailEmptyState from "../components/orders/OrderDetailEmptyState";
import OrderHeaderCard from "../components/orders/OrderHeaderCard";
import OrderItemsSummaryCard from "../components/orders/OrderItemsSummaryCard";
import OrderShippingCard from "../components/orders/OrderShippingCard";
import OrderTimelineCard from "../components/orders/OrderTimelineCard";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import useOrderDetail from "../hooks/useOrderDetail";
import usePageTitle from "../hooks/usePageTitle";
import { formatOrderCode } from "../utils/format";
import { reorderOrderItems } from "../utils/reorder";
import "../css/StorefrontPages.css";
import "../css/OrdersProfile.css";

/**
 * Customer Single-Order Detail & Live Status Timeline Page (/orders/:id).
 * Composes focused order cards while `useOrderDetail` manages fetching & Socket.IO updates.
 */
export default function OrderDetailPage() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const { addItem, openDrawer } = useCart();
  const { showToast } = useToast();
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  const shortId = id ? formatOrderCode(id) : "";
  usePageTitle(shortId ? `Order #${shortId}` : "Order Details");

  const {
    order,
    loading,
    error,
    errorStatus,
    busy,
    reload,
    handleDownloadInvoice,
    handleCancelOrder,
    handleCompletePayment,
  } = useOrderDetail(id);

  if (loading) {
    return (
      <main className="sf-page">
        <p className="sf-status">Loading order details...</p>
      </main>
    );
  }

  if (error || !order) {
    return (
      <OrderDetailEmptyState
        orderId={id}
        error={error}
        errorStatus={errorStatus}
        isAuthenticated={isAuthenticated}
        onRetry={reload}
      />
    );
  }

  const orderId = String(order._id || order.id || id);

  async function confirmOrderCancellation() {
    await handleCancelOrder();
    setCancelConfirmOpen(false);
  }

  return (
    <main className="sf-page">
      <div className="sf-breadcrumb">
        <Link to="/orders" className="sf-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Orders
        </Link>
      </div>

      <OrderHeaderCard
        order={order}
        orderId={orderId}
        busy={busy}
        onCompletePayment={handleCompletePayment}
        onDownloadInvoice={handleDownloadInvoice}
        onRequestCancel={() => setCancelConfirmOpen(true)}
        onReorder={() =>
          reorderOrderItems(order, addItem, showToast, openDrawer)
        }
      />

      <div className="sf-two-col">
        <OrderItemsSummaryCard order={order} />
        <OrderShippingCard order={order} />
      </div>

      <OrderTimelineCard history={order.statusHistory} />

      <ConfirmModal
        isOpen={cancelConfirmOpen}
        title="Cancel Order"
        message={`Are you sure you want to cancel Order #${orderId.slice(-8)}?`}
        confirmLabel="Cancel Order"
        busy={busy}
        onConfirm={confirmOrderCancellation}
        onCancel={() => setCancelConfirmOpen(false)}
      />
    </main>
  );
}
