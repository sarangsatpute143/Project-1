import { Plus, Trash2 } from "lucide-react";
import { formatDate, money } from "../../utils/format";
import { getRecordId } from "./adminHelpers";

/**
 * Admin Operations -> Coupons panel: create new promo codes and view/deactivate existing ones.
 */
export default function AdminCouponsPanel({
  coupons,
  loading,
  couponForm,
  setCouponForm,
  creatingCoupon,
  onCreateCoupon,
  onDeactivateCoupon,
}) {
  return (
    <div className="admin-stack">
      <form className="inline-panel-form" onSubmit={onCreateCoupon}>
        <label>
          Code
          <input
            type="text"
            value={couponForm.code}
            onChange={(e) =>
              setCouponForm({ ...couponForm, code: e.target.value })
            }
            placeholder="SAVE20"
            required
          />
        </label>
        <label>
          Type
          <select
            value={couponForm.discountType}
            onChange={(e) =>
              setCouponForm({ ...couponForm, discountType: e.target.value })
            }
          >
            <option value="percentage">Percentage (%)</option>
            <option value="flat">Flat (₹)</option>
          </select>
        </label>
        <label>
          Value
          <input
            type="number"
            min="1"
            value={couponForm.value}
            onChange={(e) =>
              setCouponForm({ ...couponForm, value: e.target.value })
            }
            placeholder="10"
            required
          />
        </label>
        <label>
          Min Order (₹)
          <input
            type="number"
            min="0"
            value={couponForm.minOrderAmount}
            onChange={(e) =>
              setCouponForm({
                ...couponForm,
                minOrderAmount: e.target.value,
              })
            }
            placeholder="0"
          />
        </label>
        <label>
          Max Discount (₹)
          <input
            type="number"
            min="0"
            value={couponForm.maxDiscount}
            onChange={(e) =>
              setCouponForm({ ...couponForm, maxDiscount: e.target.value })
            }
            placeholder="0 = no cap"
          />
        </label>
        <label>
          Usage Limit
          <input
            type="number"
            min="0"
            value={couponForm.usageLimit}
            onChange={(e) =>
              setCouponForm({ ...couponForm, usageLimit: e.target.value })
            }
            placeholder="0 = unlimited"
          />
        </label>
        <label>
          Expires At
          <input
            type="date"
            value={couponForm.expiresAt}
            onChange={(e) =>
              setCouponForm({ ...couponForm, expiresAt: e.target.value })
            }
          />
        </label>
        <label>
          Description
          <input
            type="text"
            value={couponForm.description}
            onChange={(e) =>
              setCouponForm({ ...couponForm, description: e.target.value })
            }
            placeholder="Festive discount"
          />
        </label>

        <button
          type="submit"
          className="primary-button"
          disabled={creatingCoupon}
        >
          <Plus size={15} />
          {creatingCoupon ? "Saving..." : "Create Coupon"}
        </button>
      </form>

      {loading ? (
        <p className="table-message">Loading coupons...</p>
      ) : coupons.length === 0 ? (
        <div className="empty-state">
          <p>No coupons found.</p>
          <small>Create a coupon above to offer store discounts.</small>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Discount</th>
                <th>Min Order</th>
                <th>Usage</th>
                <th>Expires</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((coupon) => {
                const id = getRecordId(coupon);
                return (
                  <tr key={id || coupon.code}>
                    <td>
                      <strong>{coupon.code}</strong>
                      {coupon.description && (
                        <small className="muted-sub">
                          {coupon.description}
                        </small>
                      )}
                    </td>
                    <td>
                      {coupon.discountType === "percentage"
                        ? `${coupon.value}%`
                        : money(coupon.value)}
                    </td>
                    <td>{money(coupon.minOrderAmount || 0)}</td>
                    <td>
                      {coupon.usageCount || 0}
                      {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""}
                    </td>
                    <td>
                      {coupon.expiresAt ? formatDate(coupon.expiresAt) : "Never"}
                    </td>
                    <td>
                      <span
                        className={`stock-pill ${
                          coupon.active ? "stock-ok" : "stock-out"
                        }`}
                      >
                        {coupon.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      {coupon.active && (
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => onDeactivateCoupon(id)}
                        >
                          <Trash2 size={14} />
                          Deactivate
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
