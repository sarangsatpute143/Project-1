import { Eye } from "lucide-react";
import type { Order } from "../../types";
import { formatDate, money } from "../../utils/format";
import OrderStatus from "./OrderStatus";
import { getRecordId } from "./adminHelpers";

type AdminOrderRow = Order & {
  customer?: { name?: string; email?: string };
};

export interface OrderTableProps {
  orders?: AdminOrderRow[];
  loading?: boolean;
  canUpdateStatus?: boolean;
  onStatusChange: (id: string, nextStatus: string) => void;
  updatingOrderId?: string | null;
  onViewOrder?: (order: AdminOrderRow) => void;
}

/**
 * Admin table listing paginated orders, payment status, inline status dropdown, and detail trigger.
 */
export default function OrderTable({
  orders = [],
  loading = false,
  canUpdateStatus = true,
  onStatusChange,
  updatingOrderId = null,
  onViewOrder,
}: OrderTableProps) {
  if (loading) {
    return <p className="table-message">Loading orders...</p>;
  }

  if (orders.length === 0) {
    return (
      <div className="empty-state">
        <p>No matching orders found.</p>
        <small>Customer orders matching your filter will appear here.</small>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Order</th>
            <th>Customer</th>
            <th>Date</th>
            <th>Payment</th>
            <th>Total</th>
            <th>Order Status</th>
            {onViewOrder && <th>Details</th>}
          </tr>
        </thead>

        <tbody>
          {orders.map((order, index) => {
            const orderId = getRecordId(order);
            const isUpdating = Boolean(orderId) && updatingOrderId === orderId;

            return (
              <tr key={orderId || index}>
                <td>
                  <strong>#{orderId ? orderId.slice(-8) : "N/A"}</strong>
                </td>

                <td>
                  <div className="customer-info">
                    <strong>
                      {order.name || order.customer?.name || "Customer"}
                    </strong>
                    <small>{order.email || order.customer?.email || ""}</small>
                  </div>
                </td>

                <td>{order.createdAt ? formatDate(order.createdAt) : "—"}</td>

                <td>
                  <div className="customer-info">
                    <strong>{order.paymentMethod || "COD"}</strong>
                    <small>{order.paymentStatus || "Pending"}</small>
                  </div>
                </td>

                <td>
                  <strong>{money(order.total ?? 0)}</strong>
                </td>

                <td>
                  <OrderStatus
                    value={order.status}
                    disabled={!canUpdateStatus || isUpdating}
                    onChange={(newStatus: string) =>
                      onStatusChange(orderId, newStatus)
                    }
                  />
                  {isUpdating && (
                    <small className="updating-text">Updating...</small>
                  )}
                </td>

                {onViewOrder && (
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        onClick={() => onViewOrder(order)}
                        aria-label={`View order ${orderId.slice(-8)}`}
                        title="Order details"
                      >
                        <Eye size={16} />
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
  );
}
