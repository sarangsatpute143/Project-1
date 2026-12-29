import { useEffect, useRef, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import useDebounce from "../../hooks/useDebounce";
import { downloadOrdersCsv, getOrdersPage } from "../../services/api";
import type { Order, PaginationMeta } from "../../types";
import OrderDetailsModal from "./OrderDetailsModal";
import OrderTable from "./OrderTable";
import PaginationBar from "./PaginationBar";
import { getErrorMessage, getRecordId } from "./adminHelpers";

const PAGE_LIMIT = 10;

const STATUS_FILTERS = [
  "All",
  "Pending Payment",
  "Payment Review",
  "Received",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export interface OrdersSectionProps {
  fallbackOrders?: Order[];
  refreshKey?: number;
  canUpdateStatus?: boolean;
  canExport?: boolean;
  canRefund?: boolean;
  onStatusChange: (
    id: string,
    statusOrPayload: string | Record<string, unknown>,
  ) => Promise<Order | null>;
  updatingOrderId?: string | null;
  onOrderUpdated: (updatedOrder: Order) => void;
  showToast: (message: string) => void;
}

/**
 * Upgraded Orders tab with server-side pagination, search/status filter, CSV export, and details modal.
 */
export default function OrdersSection({
  fallbackOrders = [],
  refreshKey = 0,
  canUpdateStatus = true,
  canExport = true,
  canRefund = true,
  onStatusChange,
  updatingOrderId = null,
  onOrderUpdated,
  showToast,
}: OrdersSectionProps) {
  const [orders, setOrders] = useState<Order[]>(fallbackOrders);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: fallbackOrders.length,
    page: 1,
    pages: 1,
    limit: PAGE_LIMIT,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search.trim(), 250);
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [exporting, setExporting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const fallbackRef = useRef(fallbackOrders);
  useEffect(() => {
    fallbackRef.current = fallbackOrders;
  }, [fallbackOrders]);

  useEffect(() => {
    let isCancelled = false;

    async function loadOrders() {
      try {
        setLoading(true);
        setError("");
        const { orders: pageItems, pagination: meta } = await getOrdersPage({
          page,
          limit: PAGE_LIMIT,
          status: statusFilter === "All" ? "" : statusFilter,
          search: debouncedSearch,
        });
        if (isCancelled) return;
        setOrders(Array.isArray(pageItems) ? pageItems : []);
        setPagination(
          meta || {
            total: pageItems.length,
            page,
            pages: 1,
            limit: PAGE_LIMIT,
          },
        );
      } catch (err) {
        if (isCancelled) return;
        setError(getErrorMessage(err, "Could not load orders."));
        setOrders(fallbackRef.current);
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadOrders();

    return () => {
      isCancelled = true;
    };
  }, [page, statusFilter, debouncedSearch, reloadKey, refreshKey]);

  function handleStatusFilterChange(value: string) {
    setStatusFilter(value);
    setPage(1);
  }

  async function handleExportCsv() {
    try {
      setExporting(true);
      await downloadOrdersCsv();
      showToast("Orders CSV exported.");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not export orders CSV."));
    } finally {
      setExporting(false);
    }
  }

  async function handleStatusChangeLocal(
    id: string,
    statusOrPayload: string | Record<string, unknown>,
  ) {
    const updatedOrder = await onStatusChange(id, statusOrPayload);
    const nextStatus =
      typeof statusOrPayload === "string"
        ? statusOrPayload
        : String(statusOrPayload?.status || "");

    setOrders((current) =>
      current.map((order) => {
        if (getRecordId(order) !== String(id)) return order;
        return updatedOrder || { ...order, status: nextStatus };
      }),
    );

    if (updatedOrder && getRecordId(selectedOrder) === String(id)) {
      setSelectedOrder(updatedOrder);
    }

    return updatedOrder;
  }

  function handleRefundedOrder(updatedOrder: Order) {
    const targetId = getRecordId(updatedOrder);
    setOrders((current) =>
      current.map((order) =>
        getRecordId(order) === targetId ? updatedOrder : order,
      ),
    );
    onOrderUpdated(updatedOrder);
  }

  return (
    <section className="admin-panel">
      <div className="section-heading">
        <div>
          <h2>Orders Management</h2>
          <p>
            Showing {orders.length} of {pagination.total} orders.
          </p>
        </div>

        <div className="toolbar-actions">
          {canExport && (
            <button
              type="button"
              className="secondary-button"
              disabled={exporting}
              onClick={handleExportCsv}
            >
              <Download size={15} />
              {exporting ? "Exporting..." : "Export CSV"}
            </button>
          )}

          <button
            type="button"
            className="text-button"
            disabled={loading}
            onClick={() => setReloadKey((k) => k + 1)}
          >
            <RefreshCw size={15} />
            {loading ? "Refreshing..." : "Refresh Orders"}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="table-message">
          {error}
        </p>
      )}

      <div className="filter-bar">
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search all orders by ID, name, or email..."
          aria-label="Search orders"
        />

        <select
          value={statusFilter}
          onChange={(event) => handleStatusFilterChange(event.target.value)}
          aria-label="Filter by order status"
        >
          {STATUS_FILTERS.map((status) => (
            <option key={status} value={status}>
              {status === "All" ? "All Statuses" : status}
            </option>
          ))}
        </select>
      </div>

      <OrderTable
        orders={orders}
        loading={loading}
        canUpdateStatus={canUpdateStatus}
        onStatusChange={handleStatusChangeLocal}
        updatingOrderId={updatingOrderId}
        onViewOrder={setSelectedOrder}
      />

      <PaginationBar
        page={pagination.page}
        pages={pagination.pages}
        total={pagination.total}
        limit={pagination.limit}
        loading={loading}
        onPageChange={setPage}
      />

      <OrderDetailsModal
        order={selectedOrder}
        canRefund={canRefund}
        canUpdateStatus={canUpdateStatus}
        onStatusChange={handleStatusChangeLocal}
        onClose={() => setSelectedOrder(null)}
        onOrderUpdated={handleRefundedOrder}
        showToast={showToast}
      />
    </section>
  );
}
