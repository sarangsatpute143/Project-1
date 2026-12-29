import { money } from "../../utils/format";

/**
 * Displays line items and price breakdown (subtotal, discount, delivery, total) for an order.
 */
export default function OrderItemsSummaryCard({ order }) {
  const items = Array.isArray(order.items) ? order.items : [];

  return (
    <section className="sf-card">
      <h2 className="sf-card-heading">Items &amp; Price Summary</h2>

      <ul className="sf-order-items">
        {items.map((item, idx) => (
          <li key={item.productId || idx}>
            <span>
              {item.name} × {item.quantity}{" "}
              <small className="sf-muted">({money(item.price)} each)</small>
            </span>
            <strong>{money(Number(item.price) * Number(item.quantity))}</strong>
          </li>
        ))}
      </ul>

      <div className="sf-totals-box">
        <div className="sf-total-line">
          <span>Subtotal</span>
          <span>{money(order.subtotal ?? 0)}</span>
        </div>
        {Number(order.discount || 0) > 0 && (
          <div className="sf-total-line is-discount">
            <span>
              Discount{order.couponCode ? ` (${order.couponCode})` : ""}
            </span>
            <span>-{money(order.discount)}</span>
          </div>
        )}
        <div className="sf-total-line">
          <span>Delivery</span>
          <span>
            {Number(order.delivery || 0) === 0
              ? "FREE"
              : money(order.delivery)}
          </span>
        </div>
        <div className="sf-total-line is-grand">
          <strong>Total</strong>
          <strong>{money(order.total ?? 0)}</strong>
        </div>
      </div>
    </section>
  );
}
