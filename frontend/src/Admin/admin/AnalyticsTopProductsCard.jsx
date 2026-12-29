import { ShoppingCart } from "lucide-react";
import { money } from "../../utils/format";

/**
 * Analytics Section 3: Top-selling products ranked by non-cancelled order revenue.
 */
export default function AnalyticsTopProductsCard({ topProducts }) {
  return (
    <section className="admin-panel">
      <div className="section-heading">
        <div>
          <h2>Top Selling Products</h2>
          <p>Ranked by non-cancelled order revenue.</p>
        </div>
      </div>

      {topProducts.length === 0 ? (
        <div className="empty-state">
          <ShoppingCart size={28} />
          <p>No product sales recorded yet.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="admin-table compact-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Units Sold</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {topProducts.map((item, idx) => (
                <tr key={item._id || item.name || idx}>
                  <td>
                    <strong>{item.name}</strong>
                  </td>
                  <td>{item.soldQuantity ?? 0}</td>
                  <td>
                    <strong>{money(item.totalRevenue ?? 0)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
