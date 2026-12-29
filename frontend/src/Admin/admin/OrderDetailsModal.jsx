import { useRef, useState } from "react";
import { FileDown, RotateCcw, X } from "lucide-react";
import useEscapeKey from "../../hooks/useEscapeKey";
import useFocusTrap from "../../hooks/useFocusTrap";
import { downloadInvoice, refundOrder } from "../../services/api";
import { formatDate, money } from "../../utils/format";
import ConfirmModal from "./ConfirmModal";
import OrderTrackingForm from "./OrderTrackingForm";
import {
  getErrorMessage,
  getRecordId,
  saveBlobDownload,
} from "./adminHelpers";

function OrderDetailsContent({
  order,
  canRefund,
  canUpdateStatus,
  onStatusChange,
  onClose,
  onOrderUpdated,
  showToast,
}) {
  const [status, setStatus] = useState(order.status || "Received");
  const [carrier, setCarrier] = useState(order.carrier || "");
  const [trackingNumber, setTrackingNumber] = useState(
    order.trackingNumber || "",
  );
  const [trackingUrl, setTrackingUrl] = useState(order.trackingUrl || "");
  const [statusNote, setStatusNote] = useState("");
  const [refundNote, setRefundNote] = useState("");
  const [confirmRefundOpen, setConfirmRefundOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef(null);

  useEscapeKey(!busy && !confirmRefundOpen, onClose);
  useFocusTrap(!confirmRefundOpen, dialogRef);

  const orderId = getRecordId(order);
  const items = Array.isArray(order.items) ? order.items : [];
  const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];
  const isRefunded = order.paymentStatus === "Refunded";

  async function handleDownloadInvoice() {
    try {
      setBusy(true);
      const blob = await downloadInvoice(orderId);
      saveBlobDownload(blob, `Invoice-${orderId.slice(-8)}.pdf`);
      showToast("Invoice downloaded.");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not download invoice."));
    } finally {
      setBusy(false);
    }
  }

  async function handleTrackingSubmit(event) {
    event.preventDefault();
    if (!onStatusChange) return;

    try {
      setBusy(true);
      const updated = await onStatusChange(orderId, {
        status,
        carrier: carrier.trim(),
        trackingNumber: trackingNumber.trim(),
        trackingUrl: trackingUrl.trim(),
        note: statusNote.trim(),
      });
      if (updated) {
        onOrderUpdated(updated);
      }
      setStatusNote("");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update shipment tracking."));
    } finally {
      setBusy(false);
    }
  }

  async function confirmRefund() {
    try {
      setBusy(true);
      const result = await refundOrder(orderId, {
        note: refundNote.trim() || "Refund processed by store admin",
      });
      showToast(result?.message || "Order refunded.");
      if (result?.order) {
        onOrderUpdated(result.order);
      }
      setConfirmRefundOpen(false);
      onClose();
    } catch (err) {
      showToast(getErrorMessage(err, "Could not refund order."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="editor-overlay">
      <section
        ref={dialogRef}
        className="product-editor"
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-details-title"
      >
        <div className="editor-header">
          <div>
            <h2 id="order-details-title">Order #{orderId.slice(-8)}</h2>
            <p>
              Placed {order.createdAt ? formatDate(order.createdAt) : "—"} •{" "}
              {order.status}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close order details"
          >
            <X size={20} />
          </button>
        </div>

        <div className="detail-grid">
          <div className="detail-card">
            <h3>Customer &amp; Shipping</h3>
            <p>
              <strong>{order.name || "Customer"}</strong>
            </p>
            <p>{order.email}</p>
            <p>{order.phone}</p>
            <p>
              {[order.address, order.city, order.state, order.pincode]
                .filter(Boolean)
                .join(", ")}
            </p>
            {order.allocatedWarehouse && (
              <small>Warehouse: {order.allocatedWarehouse}</small>
            )}
          </div>

          <div className="detail-card">
            <h3>Payment &amp; Totals</h3>
            <p>
              Method: <strong>{order.paymentMethod || "COD"}</strong> (
              {order.paymentStatus || "Pending"})
            </p>
            <p>Subtotal: {money(order.subtotal ?? 0)}</p>
            <p>Delivery: {money(order.delivery ?? 0)}</p>
            {Number(order.discount || 0) > 0 && (
              <p>Discount: -{money(order.discount)}</p>
            )}
            <p>
              <strong>Total: {money(order.total ?? 0)}</strong>
            </p>
          </div>
        </div>

        <div className="table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Line Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={item.productId || idx}>
                  <td>{item.name}</td>
                  <td>{item.quantity}</td>
                  <td>{money(item.price)}</td>
                  <td>{money(Number(item.price) * Number(item.quantity))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {canUpdateStatus && onStatusChange && !isRefunded && (
          <OrderTrackingForm
            status={status}
            onStatusChange={setStatus}
            carrier={carrier}
            onCarrierChange={setCarrier}
            trackingNumber={trackingNumber}
            onTrackingNumberChange={setTrackingNumber}
            trackingUrl={trackingUrl}
            onTrackingUrlChange={setTrackingUrl}
            statusNote={statusNote}
            onStatusNoteChange={setStatusNote}
            busy={busy}
            onSubmit={handleTrackingSubmit}
          />
        )}

        {history.length > 0 && (
          <div className="detail-card">
            <h3>Status History</h3>
            <ul className="timeline-list">
              {history.map((entry, idx) => (
                <li key={idx}>
                  <strong>{entry.status}</strong> —{" "}
                  <span>{entry.note || "Updated"}</span> (
                  {entry.changedAt ? formatDate(entry.changedAt) : "—"})
                </li>
              ))}
            </ul>
          </div>
        )}

        {canRefund && !isRefunded && (
          <label className="refund-note-label">
            Refund Note (optional)
            <input
              type="text"
              value={refundNote}
              onChange={(event) => setRefundNote(event.target.value)}
              placeholder="Reason for refunding this order"
            />
          </label>
        )}

        <div className="editor-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={handleDownloadInvoice}
            disabled={busy}
          >
            <FileDown size={16} />
            Download Invoice PDF
          </button>

          {canRefund && !isRefunded && (
            <button
              type="button"
              className="danger-button"
              onClick={() => setConfirmRefundOpen(true)}
              disabled={busy}
            >
              <RotateCcw size={16} />
              Refund &amp; Cancel
            </button>
          )}
        </div>
      </section>

      <ConfirmModal
        isOpen={confirmRefundOpen}
        title="Refund & Cancel Order"
        message={`Issue a refund for Order #${orderId.slice(-8)} and cancel it? Stock will be restored.`}
        confirmLabel="Refund & Cancel"
        busy={busy}
        onConfirm={confirmRefund}
        onCancel={() => setConfirmRefundOpen(false)}
      />
    </div>
  );
}

/**
 * Modal inspecting full order line items, shipping details, tracking updates, invoice download, and refunds.
 */
export default function OrderDetailsModal({
  order,
  canRefund = true,
  canUpdateStatus = false,
  onStatusChange,
  onClose,
  onOrderUpdated,
  showToast,
}) {
  if (!order) return null;

  return (
    <OrderDetailsContent
      key={getRecordId(order)}
      order={order}
      canRefund={canRefund}
      canUpdateStatus={canUpdateStatus}
      onStatusChange={onStatusChange}
      onClose={onClose}
      onOrderUpdated={onOrderUpdated}
      showToast={showToast}
    />
  );
}
