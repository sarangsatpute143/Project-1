import { useSearchParams } from "react-router-dom";
import AdminCouponsPanel from "./AdminCouponsPanel";
import AdminReturnsPanel from "./AdminReturnsPanel";
import AdminReviewsPanel from "./AdminReviewsPanel";
import AdminSubscriptionsPanel from "./AdminSubscriptionsPanel";
import AdminSupportPanel from "./AdminSupportPanel";
import AdminWarehousesPanel from "./AdminWarehousesPanel";
import {
  getAllowedOperationTabs,
  hasAdminPermission,
  isFullAdmin,
} from "./adminPermissions";
import useAdminOperations from "./useAdminOperations";

const OP_LABELS = {
  coupons: "Coupons",
  returns: "Returns & Exchanges",
  warehouses: "Warehouses",
  subscriptions: "Subscriptions",
  support: "Support & Newsletter",
  reviews: "Review Moderation",
};

/**
 * Store Operations tab: switches between Coupons, Returns & Exchanges,
 * Warehouses, Subscriptions, Support Inbox, and Review Moderation panels.
 */
export default function AdminOperations({ user, showToast }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const baseOps = getAllowedOperationTabs(user);

  const visibleOps = [...baseOps];
  if (
    hasAdminPermission(user, "subscriptions:read") &&
    !visibleOps.includes("subscriptions")
  ) {
    visibleOps.push("subscriptions");
  }
  if (hasAdminPermission(user, "users:read") && !visibleOps.includes("support")) {
    visibleOps.push("support");
  }
  if (
    hasAdminPermission(user, "reviews:manage") &&
    !visibleOps.includes("reviews")
  ) {
    visibleOps.push("reviews");
  }

  const requestedOp = searchParams.get("op");
  const section = visibleOps.includes(requestedOp)
    ? requestedOp
    : visibleOps[0] || "returns";

  const canWriteReturns = hasAdminPermission(user, "returns:write");
  const canProcessBilling = isFullAdmin(user);
  const ops = useAdminOperations(section, visibleOps.length, showToast);

  function selectOperation(nextOp) {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("tab", "operations");
    nextParams.set("op", nextOp);
    setSearchParams(nextParams);
  }

  return (
    <section className="admin-panel">
      <div className="section-heading">
        <div>
          <h2>Store Operations</h2>
          <p>
            Manage promo coupons, returns, hubs, subscriptions, support, and
            reviews.
          </p>
        </div>

        <div className="subtab-pills" role="tablist" aria-label="Operations">
          {visibleOps.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={section === key}
              className={section === key ? "subtab-active" : "subtab-btn"}
              onClick={() => selectOperation(key)}
            >
              {OP_LABELS[key] || key}
            </button>
          ))}
        </div>
      </div>

      {ops.error && (
        <p role="alert" className="table-message">
          {ops.error}
        </p>
      )}

      {section === "coupons" && (
        <AdminCouponsPanel
          coupons={ops.coupons}
          loading={ops.loading}
          couponForm={ops.couponForm}
          setCouponForm={ops.setCouponForm}
          creatingCoupon={ops.creatingCoupon}
          onCreateCoupon={ops.handleCreateCoupon}
          onDeactivateCoupon={ops.handleDeactivateCoupon}
        />
      )}

      {section === "returns" && (
        <AdminReturnsPanel
          returnsList={ops.returnsList}
          loading={ops.loading}
          returnFilter={ops.returnFilter}
          onFilterChange={(value) => {
            ops.setReturnFilter(value);
            ops.setReturnPage(1);
          }}
          page={ops.returnPage}
          total={ops.returnsTotal}
          limit={ops.RETURNS_LIMIT}
          onPageChange={ops.setReturnPage}
          canWriteReturns={canWriteReturns}
          busyReturnId={ops.busyReturnId}
          onStatusChange={ops.handleReturnStatus}
          onInspectReturn={ops.handleInspectReturn}
          onRefresh={ops.refresh}
        />
      )}

      {section === "warehouses" && (
        <AdminWarehousesPanel
          warehouses={ops.warehouses}
          loading={ops.loading}
          warehouseForm={ops.warehouseForm}
          setWarehouseForm={ops.setWarehouseForm}
          creatingWarehouse={ops.creatingWarehouse}
          onCreateWarehouse={ops.handleCreateWarehouse}
          showToast={showToast}
        />
      )}

      {section === "subscriptions" && (
        <AdminSubscriptionsPanel
          runningBilling={ops.runningBilling}
          billingResult={ops.billingResult}
          onRunBilling={ops.handleRunSubscriptions}
          canProcessBilling={canProcessBilling}
        />
      )}

      {section === "support" && <AdminSupportPanel showToast={showToast} />}

      {section === "reviews" && <AdminReviewsPanel showToast={showToast} />}
    </section>
  );
}
