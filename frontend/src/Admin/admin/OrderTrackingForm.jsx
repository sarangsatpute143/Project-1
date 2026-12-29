import { Truck } from "lucide-react";
import { ORDER_STATUSES } from "./adminHelpers";

/**
 * Admin Order Details sub-form for updating order status and courier tracking metadata.
 */
export default function OrderTrackingForm({
  status,
  onStatusChange,
  carrier,
  onCarrierChange,
  trackingNumber,
  onTrackingNumberChange,
  trackingUrl,
  onTrackingUrlChange,
  statusNote,
  onStatusNoteChange,
  busy,
  onSubmit,
}) {
  return (
    <form className="detail-card" onSubmit={onSubmit}>
      <h3>
        <Truck size={15} aria-hidden="true" /> Update Status &amp; Shipment
        Tracking
      </h3>

      <div className="form-row">
        <label>
          Order Status
          <select
            value={status}
            onChange={(event) => onStatusChange(event.target.value)}
            disabled={busy}
          >
            {ORDER_STATUSES.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>

        <label>
          Courier / Carrier
          <input
            type="text"
            value={carrier}
            onChange={(event) => onCarrierChange(event.target.value)}
            placeholder="e.g. Delhivery, BlueDart"
            disabled={busy}
          />
        </label>
      </div>

      <div className="form-row">
        <label>
          Tracking Number
          <input
            type="text"
            value={trackingNumber}
            onChange={(event) => onTrackingNumberChange(event.target.value)}
            placeholder="AWB or tracking ID"
            disabled={busy}
          />
        </label>

        <label>
          Tracking Link (optional)
          <input
            type="url"
            value={trackingUrl}
            onChange={(event) => onTrackingUrlChange(event.target.value)}
            placeholder="https://carrier.example/track/..."
            disabled={busy}
          />
        </label>
      </div>

      <label>
        Timeline Note (optional)
        <input
          type="text"
          value={statusNote}
          onChange={(event) => onStatusNoteChange(event.target.value)}
          placeholder="Visible on customer status timeline"
          disabled={busy}
        />
      </label>

      <div className="editor-actions">
        <button type="submit" className="primary-button" disabled={busy}>
          {busy ? "Saving..." : "Save Status & Tracking"}
        </button>
      </div>
    </form>
  );
}
