import { Clock } from "lucide-react";
import { formatDate } from "../../utils/format";

/**
 * Displays chronological status history updates for a customer order.
 * @param {{ history?: import("../../types").OrderStatusHistoryEntry[] }} props
 */
export default function OrderTimelineCard({ history }) {
  const entries = Array.isArray(history) ? history : [];
  if (entries.length === 0) return null;

  return (
    <section className="sf-card">
      <h2 className="sf-card-heading">
        <Clock size={18} aria-hidden="true" /> Status Timeline
      </h2>
      <ul className="sf-timeline-list">
        {entries.map((entry, idx) => (
          <li key={`${entry.status}-${idx}`} className="sf-timeline-item">
            <div>
              <strong>{entry.status}</strong>
              {entry.note && <p className="sf-muted">{entry.note}</p>}
            </div>
            <small className="sf-muted">
              {entry.changedAt ? formatDate(entry.changedAt) : ""}
            </small>
          </li>
        ))}
      </ul>
    </section>
  );
}
