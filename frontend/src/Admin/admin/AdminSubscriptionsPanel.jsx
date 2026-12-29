import { useEffect, useState } from "react";
import { Play, RefreshCw, Repeat } from "lucide-react";
import { getAdminSubscriptionsPage } from "../../services/api";
import { formatDate, money } from "../../utils/format";
import PaginationBar from "./PaginationBar";
import { getErrorMessage, getRecordId } from "./adminHelpers";

const SUBSCRIPTIONS_LIMIT = 10;

/**
 * Admin Operations -> Subscriptions panel: lists recurring customer subscriptions
 * and lets full admins run due recurring billing orders on demand.
 */
export default function AdminSubscriptionsPanel({
  runningBilling,
  billingResult,
  onRunBilling,
  canProcessBilling = true,
}) {
  const [subscriptions, setSubscriptions] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    async function loadSubscriptions() {
      try {
        setLoading(true);
        setError("");
        const res = await getAdminSubscriptionsPage({
          page,
          limit: SUBSCRIPTIONS_LIMIT,
          status: statusFilter,
        });
        if (isCancelled) return;
        setSubscriptions(Array.isArray(res.subscriptions) ? res.subscriptions : []);
        setTotal(res.total ?? 0);
      } catch (err) {
        if (!isCancelled) {
          setError(getErrorMessage(err, "Could not load subscriptions."));
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadSubscriptions();

    return () => {
      isCancelled = true;
    };
  }, [page, statusFilter, reloadTick]);

  return (
    <div className="admin-stack">
      {canProcessBilling && (
        <div className="detail-card subscription-card">
          <h3>Recurring Subscriptions Billing Processor</h3>
          <p>
            Run due recurring subscription orders on demand. Normally triggered
            on schedule by the backend subscription worker.
          </p>
          <div className="toolbar-actions">
            <button
              type="button"
              className="primary-button"
              disabled={runningBilling}
              onClick={async () => {
                await onRunBilling?.();
                setReloadTick((t) => t + 1);
              }}
            >
              <Play size={15} aria-hidden="true" />
              {runningBilling ? "Processing..." : "Process Due Subscriptions"}
            </button>
          </div>
          {billingResult && (
            <p className="table-message">{billingResult.message}</p>
          )}
        </div>
      )}

      <div className="detail-card">
        <div className="section-heading">
          <div>
            <h3>Customer Subscriptions</h3>
            <p>
              Showing {subscriptions.length} of {total} recurring deliveries.
            </p>
          </div>

          <div className="toolbar-actions">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter subscriptions by status"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PAUSED">Paused</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <button
              type="button"
              className="text-button"
              disabled={loading}
              onClick={() => setReloadTick((t) => t + 1)}
            >
              <RefreshCw size={15} aria-hidden="true" />
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="table-message">
            {error}
          </p>
        )}

        {loading ? (
          <p className="table-message">Loading subscriptions...</p>
        ) : subscriptions.length === 0 ? (
          <div className="empty-state">
            <Repeat size={26} aria-hidden="true" />
            <p>No customer subscriptions found.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Frequency</th>
                  <th>Qty</th>
                  <th>Amount</th>
                  <th>Next Billing</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((sub) => (
                  <tr key={getRecordId(sub) || sub.productName}>
                    <td>
                      <strong>{sub.productName || "Product"}</strong>
                      {sub.variantSku && <small>{sub.variantSku}</small>}
                    </td>
                    <td>{sub.frequency}</td>
                    <td>{sub.quantity || 1}</td>
                    <td>
                      {money(
                        Number(sub.unitPrice || 0) * Number(sub.quantity || 1),
                      )}
                    </td>
                    <td>
                      {sub.nextBillingDate
                        ? formatDate(sub.nextBillingDate)
                        : "—"}
                    </td>
                    <td>
                      <span
                        className={`stock-pill ${sub.status === "ACTIVE" ? "stock-ok" : "stock-low"}`}
                      >
                        {sub.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <PaginationBar
          page={page}
          pages={Math.ceil(total / SUBSCRIPTIONS_LIMIT) || 1}
          total={total}
          limit={SUBSCRIPTIONS_LIMIT}
          loading={loading}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
