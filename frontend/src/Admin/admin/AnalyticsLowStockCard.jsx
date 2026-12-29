import { AlertTriangle } from "lucide-react";
import { getRecordId } from "./adminHelpers";

/**
 * Analytics Section 2: Low-stock inventory threshold monitor with quick restock buttons.
 */
export default function AnalyticsLowStockCard({
  threshold,
  onThresholdChange,
  lowStockProducts,
  onRestock,
}) {
  return (
    <section className="admin-panel">
      <div className="section-heading">
        <div>
          <h2>Low Stock Alerts</h2>
          <p>Active products at or below {threshold} units.</p>
        </div>

        <select
          value={threshold}
          onChange={(event) => onThresholdChange(Number(event.target.value))}
          aria-label="Low stock threshold"
        >
          <option value={5}>≤ 5 units</option>
          <option value={10}>≤ 10 units</option>
          <option value={20}>≤ 20 units</option>
        </select>
      </div>

      {lowStockProducts.length === 0 ? (
        <div className="empty-state">
          <AlertTriangle size={28} />
          <p>Inventory levels look healthy.</p>
          <small>No active products are below your threshold.</small>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="admin-table compact-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Stock</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {lowStockProducts.map((item) => {
                const id = getRecordId(item);
                return (
                  <tr key={id || item.name}>
                    <td>
                      <strong>{item.name}</strong>
                      <small className="muted-sub">{item.category}</small>
                    </td>
                    <td>
                      <span
                        className={`stock-pill ${
                          Number(item.stock ?? 0) <= 0
                            ? "stock-out"
                            : "stock-low"
                        }`}
                      >
                        {item.stock ?? 0} left
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => onRestock(item)}
                      >
                        Restock
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
