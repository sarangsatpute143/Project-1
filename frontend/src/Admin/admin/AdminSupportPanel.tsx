import { useEffect, useState } from "react";
import { CheckCircle2, Download, Mail, RefreshCw, RotateCcw } from "lucide-react";
import {
  getAdminSupportMessages,
  getNewsletterSubscribers,
  updateSupportMessageStatus,
} from "../../services/api";
import type { NewsletterSubscriber, SupportMessage } from "../../types";
import { downloadBlobFile, formatDate } from "../../utils/format";
import PaginationBar from "./PaginationBar";
import { getErrorMessage, getRecordId } from "./adminHelpers";

const MESSAGES_LIMIT = 8;
const SUBSCRIBERS_LIMIT = 15;

interface AdminSupportPanelProps {
  showToast?: (message: string) => void;
}

/**
 * Admin / Support panel managing customer contact inquiries and newsletter subscribers.
 */
export default function AdminSupportPanel({ showToast }: AdminSupportPanelProps) {
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [msgPage, setMsgPage] = useState(1);
  const [msgTotal, setMsgTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [busyId, setBusyId] = useState("");

  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [subPage, setSubPage] = useState(1);
  const [subTotal, setSubTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    async function loadSupportData() {
      try {
        setLoading(true);
        setError("");

        const [msgRes, subRes] = await Promise.all([
          getAdminSupportMessages({
            page: msgPage,
            limit: MESSAGES_LIMIT,
            status: statusFilter,
          }),
          getNewsletterSubscribers({
            page: subPage,
            limit: SUBSCRIBERS_LIMIT,
          }),
        ]);

        if (isCancelled) return;
        setMessages(
          Array.isArray(msgRes.messages)
            ? (msgRes.messages as SupportMessage[])
            : [],
        );
        setMsgTotal(msgRes.total ?? 0);

        setSubscribers(
          Array.isArray(subRes.subscribers)
            ? (subRes.subscribers as NewsletterSubscriber[])
            : [],
        );
        setSubTotal(subRes.total ?? 0);
      } catch (err) {
        if (!isCancelled) {
          setError(getErrorMessage(err, "Could not load support inquiries."));
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadSupportData();

    return () => {
      isCancelled = true;
    };
  }, [msgPage, statusFilter, subPage, reloadTick]);

  async function handleToggleStatus(entry: SupportMessage) {
    const id = getRecordId(entry);
    if (!id) return;
    const nextStatus = entry.status === "resolved" ? "open" : "resolved";

    try {
      setBusyId(id);
      const res = await updateSupportMessageStatus(id, nextStatus);
      setMessages((current) =>
        current.map((item) =>
          getRecordId(item) === id ? { ...item, status: nextStatus } : item,
        ),
      );
      showToast?.(res?.message || `Inquiry marked as ${nextStatus}.`);
    } catch (err) {
      showToast?.(getErrorMessage(err, "Could not update inquiry status."));
    } finally {
      setBusyId("");
    }
  }

  function handleExportSubscribersCsv() {
    if (subscribers.length === 0) {
      showToast?.("No subscribers on this page to export.");
      return;
    }

    const header = "email,subscribedAt";
    const rows = subscribers.map((sub) => {
      const email = `"${String(sub.email || "").replace(/"/g, '""')}"`;
      const created = `"${String(sub.createdAt || "").replace(/"/g, '""')}"`;
      return `${email},${created}`;
    });
    const csv = [header, ...rows].join("\n");
    downloadBlobFile(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
      `markethub-subscribers-page-${subPage}.csv`,
    );
    showToast?.("Subscribers CSV exported.");
  }

  return (
    <div className="admin-stack">
      <div className="detail-card">
        <div className="section-heading">
          <div>
            <h3>Customer Support Inbox</h3>
            <p>
              Showing {messages.length} of {msgTotal} customer contact messages.
            </p>
          </div>

          <div className="toolbar-actions">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setMsgPage(1);
              }}
              aria-label="Filter support messages by status"
            >
              <option value="">All Inquiries</option>
              <option value="open">Open</option>
              <option value="resolved">Resolved</option>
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
          <p className="table-message">Loading support inquiries...</p>
        ) : messages.length === 0 ? (
          <div className="empty-state">
            <Mail size={26} aria-hidden="true" />
            <p>No support inquiries found.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Message</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((entry) => {
                  const id = getRecordId(entry);
                  const isResolved = entry.status === "resolved";
                  return (
                    <tr key={id || `${entry.email}-${entry.createdAt}`}>
                      <td>
                        <strong>{entry.name}</strong>
                        <small>{entry.email}</small>
                      </td>
                      <td>{entry.message}</td>
                      <td>
                        {entry.createdAt ? formatDate(entry.createdAt) : "—"}
                      </td>
                      <td>
                        <span
                          className={`stock-pill ${isResolved ? "stock-ok" : "stock-low"}`}
                        >
                          {entry.status || "open"}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="secondary-button"
                          disabled={busyId === id}
                          onClick={() => handleToggleStatus(entry)}
                        >
                          {isResolved ? (
                            <>
                              <RotateCcw size={14} aria-hidden="true" />
                              Reopen
                            </>
                          ) : (
                            <>
                              <CheckCircle2 size={14} aria-hidden="true" />
                              Resolve
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <PaginationBar
          page={msgPage}
          pages={Math.ceil(msgTotal / MESSAGES_LIMIT) || 1}
          total={msgTotal}
          limit={MESSAGES_LIMIT}
          loading={loading}
          onPageChange={setMsgPage}
        />
      </div>

      <div className="detail-card">
        <div className="section-heading">
          <div>
            <h3>Newsletter Subscribers</h3>
            <p>{subTotal} active subscriber(s).</p>
          </div>

          <button
            type="button"
            className="secondary-button"
            disabled={loading || subscribers.length === 0}
            onClick={handleExportSubscribersCsv}
          >
            <Download size={15} aria-hidden="true" />
            Export Page CSV
          </button>
        </div>

        {subscribers.length === 0 ? (
          <p className="table-message">No newsletter subscribers yet.</p>
        ) : (
          <div className="table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Subscribed</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map((sub) => (
                  <tr key={getRecordId(sub) || sub.email}>
                    <td>{sub.email}</td>
                    <td>{sub.createdAt ? formatDate(sub.createdAt) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <PaginationBar
          page={subPage}
          pages={Math.ceil(subTotal / SUBSCRIBERS_LIMIT) || 1}
          total={subTotal}
          limit={SUBSCRIBERS_LIMIT}
          loading={loading}
          onPageChange={setSubPage}
        />
      </div>
    </div>
  );
}
