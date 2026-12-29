import { Mail } from "lucide-react";
import { formatDate } from "../../utils/format";

/**
 * Analytics Section 4: Scan inactive customer carts and dispatch recovery emails.
 */
export default function AnalyticsAbandonedCartsCard({
  cartReport,
  scanningCarts,
  onScan,
}) {
  return (
    <section className="admin-panel">
      <div className="section-heading">
        <div>
          <h2>Abandoned Cart Recovery</h2>
          <p>
            Scan inactive carts (&gt; 2 hours old) and trigger recovery emails.
          </p>
        </div>

        <button
          type="button"
          className="primary-button"
          disabled={scanningCarts}
          onClick={onScan}
        >
          <Mail size={15} />
          {scanningCarts ? "Scanning..." : "Scan & Notify Carts"}
        </button>
      </div>

      {cartReport ? (
        <>
          <div className="mini-kpi-grid">
            <div className="mini-kpi-card">
              <span>Abandoned Carts Found</span>
              <strong>{cartReport.found ?? cartReport.processed ?? 0}</strong>
            </div>
            <div className="mini-kpi-card">
              <span>Recovery Emails Sent</span>
              <strong>{cartReport.emailsDispatched ?? 0}</strong>
            </div>
          </div>

          {Array.isArray(cartReport.abandonedCarts) &&
          cartReport.abandonedCarts.length > 0 ? (
            <div className="table-wrapper">
              <table className="admin-table compact-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Email</th>
                    <th>Items</th>
                    <th>Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {cartReport.abandonedCarts.map((cart, idx) => (
                    <tr key={cart.cartId || idx}>
                      <td>{cart.customerName}</td>
                      <td>{cart.customerEmail}</td>
                      <td>{cart.itemCount}</td>
                      <td>
                        {cart.lastUpdated ? formatDate(cart.lastUpdated) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="table-message">
              {cartReport.message || "No abandoned carts to recover."}
            </p>
          )}
        </>
      ) : (
        <div className="empty-state">
          <Mail size={26} />
          <p>Ready to scan abandoned carts.</p>
          <small>Click “Scan &amp; Notify Carts” to generate a report.</small>
        </div>
      )}
    </section>
  );
}
