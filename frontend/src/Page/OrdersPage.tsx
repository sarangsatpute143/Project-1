import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import ConfirmModal from "../components/common/ConfirmModal";
import OrdersListTab from "../components/orders/OrdersListTab";
import ReturnRequestModal from "../components/orders/ReturnRequestModal";
import ReturnsListTab from "../components/orders/ReturnsListTab";
import SubscriptionsListTab from "../components/orders/SubscriptionsListTab";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import useOrdersHistory from "../hooks/useOrdersHistory";
import usePageTitle from "../hooks/usePageTitle";
import type { Order } from "../types";
import { reorderOrderItems } from "../utils/reorder";
import "../css/StorefrontPages.css";
import "../css/OrdersProfile.css";

/**
 * Customer Orders, Returns, and Recurring Subscriptions page (/orders).
 */
export default function OrdersPage() {
  usePageTitle("My Orders");
  const { isAuthenticated } = useAuth();
  const { addItem, openDrawer } = useCart();
  const { showToast } = useToast();

  const {
    orders,
    returns,
    subscriptions,
    loading,
    error,
    busyId,
    reload,
    handleDownloadInvoice,
    handleCancelOrder,
    submitReturnRequest,
    handleSubscriptionAction,
  } = useOrdersHistory(isAuthenticated);

  const [tab, setTab] = useState<"orders" | "returns" | "subscriptions">(
    "orders",
  );
  const [pendingCancelOrderId, setPendingCancelOrderId] = useState<
    string | null
  >(null);

  // Return request modal state
  const [returnOrder, setReturnOrder] = useState<Partial<Order> | null>(null);
  const [returnItemIndex, setReturnItemIndex] = useState("all");
  const [returnType, setReturnType] = useState("RETURN");
  const [returnReason, setReturnReason] = useState("DEFECTIVE_OR_DAMAGED");
  const [returnComment, setReturnComment] = useState("");

  if (!isAuthenticated) {
    return <Navigate to="/login?redirect=/orders" replace />;
  }

  function handleOpenReturnModal(order: Partial<Order>) {
    setReturnItemIndex("all");
    setReturnOrder(order);
  }

  async function handleSubmitReturn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!returnOrder) return;

    const orderId = String(returnOrder._id || returnOrder.id || "");
    const allItems = returnOrder.items || [];
    const selectedItems =
      returnItemIndex === "all"
        ? allItems
        : [allItems[Number(returnItemIndex)]].filter(Boolean);
    if (selectedItems.length === 0 || !orderId) return;

    const ok = await submitReturnRequest(
      {
        orderId,
        type: returnType,
        items: selectedItems.map((item) => ({
          productId: item.productId,
          productName: item.name,
          quantity: item.quantity,
          unitPrice: item.price,
          reason: returnReason,
          customerComments: returnComment.trim(),
        })),
      },
      orderId,
    );

    if (ok) {
      setReturnOrder(null);
      setReturnItemIndex("all");
      setReturnComment("");
      setTab("returns");
    }
  }

  async function confirmOrderCancellation() {
    if (!pendingCancelOrderId) return;
    await handleCancelOrder(pendingCancelOrderId);
    setPendingCancelOrderId(null);
  }

  const returnOrderId = String(returnOrder?._id || returnOrder?.id || "");

  return (
    <main className="sf-page">
      <div className="sf-page-head">
        <div>
          <h1>Orders &amp; Returns</h1>
          <p className="sf-muted">
            Track deliveries, download invoices, manage returns, and control
            subscriptions.
          </p>
        </div>

        <div className="sf-tabs" role="tablist">
          {(
            [
              ["orders", `Orders (${orders.length})`],
              ["returns", `Returns (${returns.length})`],
              ["subscriptions", `Subscriptions (${subscriptions.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={tab === key ? "sf-tab is-active" : "sf-tab"}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}

          <button
            type="button"
            className="sf-btn sf-btn-secondary"
            disabled={loading}
            onClick={reload}
            aria-label="Refresh orders and subscriptions"
          >
            <RefreshCw size={15} aria-hidden="true" />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="sf-alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="sf-status">Loading your history...</p>
      ) : (
        <>
          {tab === "orders" && (
            <OrdersListTab
              orders={orders}
              busyId={busyId}
              onDownloadInvoice={handleDownloadInvoice}
              onCancelOrder={setPendingCancelOrderId}
              onRequestReturn={handleOpenReturnModal}
              onReorder={(order: Partial<Order>) =>
                reorderOrderItems(order, addItem, showToast, openDrawer)
              }
            />
          )}

          {tab === "returns" && <ReturnsListTab returns={returns} />}

          {tab === "subscriptions" && (
            <SubscriptionsListTab
              subscriptions={subscriptions}
              busyId={busyId}
              onAction={handleSubscriptionAction}
            />
          )}
        </>
      )}

      <ReturnRequestModal
        order={returnOrder}
        returnItemIndex={returnItemIndex}
        setReturnItemIndex={setReturnItemIndex}
        returnType={returnType}
        setReturnType={setReturnType}
        returnReason={returnReason}
        setReturnReason={setReturnReason}
        returnComment={returnComment}
        setReturnComment={setReturnComment}
        busy={Boolean(returnOrderId && busyId === returnOrderId)}
        onClose={() => setReturnOrder(null)}
        onSubmit={handleSubmitReturn}
      />

      <ConfirmModal
        isOpen={Boolean(pendingCancelOrderId)}
        title="Cancel Order"
        message={
          pendingCancelOrderId
            ? `Are you sure you want to cancel Order #${String(pendingCancelOrderId).slice(-8)}?`
            : ""
        }
        confirmLabel="Cancel Order"
        busy={Boolean(pendingCancelOrderId && busyId === pendingCancelOrderId)}
        onConfirm={confirmOrderCancellation}
        onCancel={() => setPendingCancelOrderId(null)}
      />
    </main>
  );
}
