import { useEffect, useState } from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import useDebounce from "../../hooks/useDebounce";
import {
  getAuditLogsPage,
  listStaff,
  updateStaffRole,
} from "../../services/api";
import { formatDate } from "../../utils/format";
import PaginationBar from "./PaginationBar";
import { getErrorMessage, getRecordId } from "./adminHelpers";

const STAFF_ROLES = [
  "superadmin",
  "admin",
  "catalog_manager",
  "fulfillment_staff",
  "customer_support",
  "customer",
];

const AUDIT_LIMIT = 15;

/**
 * Staff Roles & Paginated Immutable Audit Trail tab.
 */
export default function AdminStaffAudit({ showToast }) {
  const [staff, setStaff] = useState([]);
  const [logs, setLogs] = useState([]);
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotal, setAuditTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingStaffId, setUpdatingStaffId] = useState(null);
  const [actionFilter, setActionFilter] = useState("");
  const debouncedSearch = useDebounce(actionFilter.trim(), 250);
  const [resourceFilter, setResourceFilter] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    async function loadStaffAndAudit() {
      try {
        setLoading(true);
        setError("");

        const [staffData, auditData] = await Promise.all([
          listStaff(),
          getAuditLogsPage({
            page: auditPage,
            limit: AUDIT_LIMIT,
            resource: resourceFilter,
            search: debouncedSearch,
          }),
        ]);

        if (isCancelled) return;

        setStaff(Array.isArray(staffData) ? staffData : []);
        setLogs(Array.isArray(auditData.logs) ? auditData.logs : []);
        setAuditTotal(auditData.total ?? 0);
      } catch (err) {
        if (isCancelled) return;
        setError(getErrorMessage(err, "Could not load staff and audit logs."));
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadStaffAndAudit();

    return () => {
      isCancelled = true;
    };
  }, [auditPage, resourceFilter, debouncedSearch, reloadKey]);

  async function handleRoleChange(userId, nextRole) {
    if (!userId) return;

    try {
      setUpdatingStaffId(userId);
      const res = await updateStaffRole(userId, nextRole);
      setStaff((current) =>
        current.map((member) =>
          getRecordId(member) === userId ? { ...member, role: nextRole } : member,
        ),
      );
      showToast(res?.message || `Role updated to ${nextRole}.`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update staff role."));
    } finally {
      setUpdatingStaffId(null);
    }
  }

  const filteredLogs = logs;

  return (
    <div className="admin-stack">
      {/* Staff Roles */}
      <section className="admin-panel">
        <div className="section-heading">
          <div>
            <h2>Staff & Role Permissions</h2>
            <p>Assign RBAC roles for catalog, fulfillment, and support teams.</p>
          </div>

          <button
            type="button"
            className="text-button"
            disabled={loading}
            onClick={() => setReloadKey((k) => k + 1)}
          >
            <RefreshCw size={15} />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {error && (
          <p role="alert" className="table-message">
            {error}
          </p>
        )}

        {loading ? (
          <p className="table-message">Loading staff directory...</p>
        ) : staff.length === 0 ? (
          <div className="empty-state">
            <ShieldCheck size={28} />
            <p>No staff accounts found.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Joined</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((member) => {
                  const id = getRecordId(member);
                  const isUpdating = updatingStaffId === id;

                  return (
                    <tr key={id || member.email}>
                      <td>
                        <strong>{member.name || "Staff Member"}</strong>
                      </td>
                      <td>{member.email}</td>
                      <td>
                        {member.createdAt ? formatDate(member.createdAt) : "—"}
                      </td>
                      <td>
                        <select
                          className="status-select"
                          value={member.role || "customer"}
                          disabled={isUpdating}
                          onChange={(e) => handleRoleChange(id, e.target.value)}
                          aria-label={`Role for ${member.email}`}
                        >
                          {STAFF_ROLES.map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Audit Trail */}
      <section className="admin-panel">
        <div className="section-heading">
          <div>
            <h2>Admin Audit Trail</h2>
            <p>
              Showing {filteredLogs.length} of {auditTotal} immutable log
              entries.
            </p>
          </div>

          <div className="toolbar-actions">
            <select
              value={resourceFilter}
              onChange={(e) => {
                setResourceFilter(e.target.value);
                setAuditPage(1);
              }}
              aria-label="Filter audit logs by resource"
            >
              <option value="">All Resources</option>
              <option value="User">User / Staff</option>
              <option value="Product">Product</option>
              <option value="Order">Order</option>
              <option value="Coupon">Coupon</option>
              <option value="Return">Return</option>
            </select>

            <input
              type="search"
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setAuditPage(1);
              }}
              placeholder="Search all logs by action, resource, or admin..."
              aria-label="Filter audit logs"
              className="compact-search"
            />
          </div>
        </div>

        {loading ? (
          <p className="table-message">Loading audit logs...</p>
        ) : filteredLogs.length === 0 ? (
          <div className="empty-state">
            <p>No audit log entries recorded.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Admin</th>
                  <th>Action</th>
                  <th>Resource</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((entry, idx) => (
                  <tr key={getRecordId(entry) || idx}>
                    <td>
                      {entry.createdAt ? formatDate(entry.createdAt) : "—"}
                    </td>
                    <td>{entry.adminEmail || "—"}</td>
                    <td>
                      <code>{entry.action}</code>
                    </td>
                    <td>
                      {entry.resource}
                      {entry.resourceId
                        ? ` (${String(entry.resourceId).slice(-6)})`
                        : ""}
                    </td>
                    <td className="audit-details">
                      {entry.details ? JSON.stringify(entry.details) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <PaginationBar
          page={auditPage}
          pages={Math.ceil(auditTotal / AUDIT_LIMIT) || 1}
          total={auditTotal}
          limit={AUDIT_LIMIT}
          loading={loading}
          onPageChange={setAuditPage}
        />
      </section>
    </div>
  );
}
