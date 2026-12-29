import { RefreshCw } from "lucide-react";
import { money } from "../../utils/format";
import PaginationBar from "./PaginationBar";
import { getRecordId } from "./adminHelpers";

const RETURN_STATUSES = [
  "REQUESTED",
  "APPROVED",
  "PICKUP_SCHEDULED",
  "IN_TRANSIT",
  "INSPECTED",
  "REFUNDED",
  "REPLACED",
  "REJECTED",
];

/**
 * Admin Operations -> Returns & Exchanges panel: filter, inspect, and resolve customer returns.
 */
export default function AdminReturnsPanel({
  returnsList,
  loading,
  returnFilter,
  onFilterChange,
  page,
  total,
  limit,
  onPageChange,
  canWriteReturns,
  busyReturnId,
  onStatusChange,
  onInspectReturn,
  onRefresh,
}) {
  return (
    <div className="admin-stack">
      <div className="filter-bar">
        <select
          value={returnFilter}
          onChange={(e) => onFilterChange(e.target.value)}
          aria-label="Filter returns by status"
        >
          <option value="All">All Return Statuses</option>
          {RETURN_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="text-button"
          disabled={loading}
          onClick={onRefresh}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="table-message">Loading return requests...</p>
      ) : returnsList.length === 0 ? (
        <div className="empty-state">
          <p>No return requests found.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Return #</th>
                <th>Order</th>
                <th>Type &amp; Refund</th>
                <th>Status</th>
                {canWriteReturns && <th>Inspect &amp; Resolve</th>}
              </tr>
            </thead>
            <tbody>
              {returnsList.map((ret) => {
                const id = getRecordId(ret);
                const isBusy = busyReturnId === id;

                return (
                  <tr key={id || ret.returnNumber}>
                    <td>
                      <strong>{ret.returnNumber}</strong>
                      <small className="muted-sub">
                        {(ret.items || []).length} item(s)
                      </small>
                    </td>
                    <td>{ret.orderNumber || ret.orderId}</td>
                    <td>
                      <strong>{ret.type || "RETURN"}</strong>
                      <small className="muted-sub">
                        {money(ret.refundAmount || 0)}
                      </small>
                    </td>
                    <td>
                      <select
                        className="status-select"
                        value={ret.status}
                        disabled={!canWriteReturns || isBusy}
                        onChange={(e) => onStatusChange(id, e.target.value)}
                      >
                        {RETURN_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    {canWriteReturns && (
                      <td>
                        <div className="toolbar-actions">
                          <button
                            type="button"
                            className="text-button"
                            disabled={isBusy}
                            onClick={() => onInspectReturn(id, "REFUND")}
                          >
                            Refund
                          </button>
                          <button
                            type="button"
                            className="text-button"
                            disabled={isBusy}
                            onClick={() => onInspectReturn(id, "REPLACE")}
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            className="secondary-button"
                            disabled={isBusy}
                            onClick={() => onInspectReturn(id, "REJECT")}
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <PaginationBar
        page={page}
        pages={Math.ceil(total / limit) || 1}
        total={total}
        limit={limit}
        loading={loading}
        onPageChange={onPageChange}
      />
    </div>
  );
}
