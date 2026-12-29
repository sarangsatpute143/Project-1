import { MapPin } from "lucide-react";

/**
 * Displays customer contact, delivery address, delivery notes, and payment reference.
 */
export default function OrderShippingCard({ order }) {
  return (
    <section className="sf-card">
      <h2 className="sf-card-heading">
        <MapPin size={18} aria-hidden="true" /> Delivery &amp; Contact
      </h2>

      <div className="sf-stack">
        <div>
          <strong>{order.name}</strong>
          <p className="sf-muted">{order.phone}</p>
          <p className="sf-muted">{order.email}</p>
        </div>

        <div>
          <p>{order.address}</p>
          <p className="sf-muted">
            {order.city}, {order.state} — {order.pincode}
          </p>
        </div>

        {order.notes && (
          <div>
            <span className="sf-label">Delivery Instructions</span>
            <p className="sf-muted">{order.notes}</p>
          </div>
        )}

        {order.paymentId && (
          <div>
            <span className="sf-label">Payment Reference</span>
            <p className="sf-muted">
              <code>{order.paymentId}</code>
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
