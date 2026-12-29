import { useEffect, useState, type FormEvent } from "react";
import {
  createCoupon,
  createWarehouse,
  deleteCoupon,
  getAdminCoupons,
  getReturnsPageAdmin,
  getWarehouses,
  inspectReturnAdmin,
  processDueSubscriptionsAdmin,
  updateReturnStatusAdmin,
} from "../../services/api";
import { getErrorMessage, getRecordId } from "./adminHelpers";

const RETURNS_LIMIT = 10;

const emptyCoupon = {
  code: "",
  description: "",
  discountType: "percentage",
  value: "",
  minOrderAmount: "",
  maxDiscount: "",
  usageLimit: "",
  expiresAt: "",
};

const emptyWarehouse = {
  code: "",
  name: "",
  city: "",
  state: "",
  pincode: "",
  serviceableRegions: "",
};

/**
 * Manages data loading and mutations for the Admin Operations sub-tabs
 * (coupons, returns & exchanges, warehouses, and subscriptions).
 */
export default function useAdminOperations(
  section: string,
  allowedOpsCount: number,
  showToast: (message: string) => void,
) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  // Coupons state
  const [coupons, setCoupons] = useState<Record<string, unknown>[]>([]);
  const [couponForm, setCouponForm] = useState(emptyCoupon);
  const [creatingCoupon, setCreatingCoupon] = useState(false);

  // Returns state + pagination
  const [returnsList, setReturnsList] = useState<Record<string, unknown>[]>([]);
  const [returnFilter, setReturnFilter] = useState("All");
  const [returnPage, setReturnPage] = useState(1);
  const [returnsTotal, setReturnsTotal] = useState(0);
  const [busyReturnId, setBusyReturnId] = useState<string | null>(null);

  // Warehouses state
  const [warehouses, setWarehouses] = useState<Record<string, unknown>[]>([]);
  const [warehouseForm, setWarehouseForm] = useState(emptyWarehouse);
  const [creatingWarehouse, setCreatingWarehouse] = useState(false);

  // Subscriptions billing run state
  const [billingResult, setBillingResult] = useState<{
    message?: string;
  } | null>(null);
  const [runningBilling, setRunningBilling] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    async function loadSectionData() {
      if (
        ["subscriptions", "support", "reviews"].includes(section) ||
        allowedOpsCount === 0
      ) {
        return;
      }

      try {
        setLoading(true);
        setError("");

        if (section === "coupons") {
          const data = await getAdminCoupons();
          if (!isCancelled) {
            setCoupons(
              Array.isArray(data) ? (data as Record<string, unknown>[]) : [],
            );
          }
        } else if (section === "returns") {
          const data = await getReturnsPageAdmin({
            page: returnPage,
            limit: RETURNS_LIMIT,
            status: returnFilter === "All" ? "" : returnFilter,
          });
          if (!isCancelled) {
            setReturnsList(
              Array.isArray(data.returns)
                ? (data.returns as Record<string, unknown>[])
                : [],
            );
            setReturnsTotal(data.total ?? 0);
          }
        } else if (section === "warehouses") {
          const data = await getWarehouses();
          if (!isCancelled) {
            setWarehouses(
              Array.isArray(data) ? (data as Record<string, unknown>[]) : [],
            );
          }
        }
      } catch (err) {
        if (!isCancelled) {
          setError(getErrorMessage(err, `Could not load ${section}.`));
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    }

    loadSectionData();

    return () => {
      isCancelled = true;
    };
  }, [section, returnPage, returnFilter, refreshTick, allowedOpsCount]);

  async function handleCreateCoupon(event: FormEvent) {
    event.preventDefault();
    try {
      setCreatingCoupon(true);
      await createCoupon({
        code: couponForm.code.trim().toUpperCase(),
        description: couponForm.description.trim(),
        discountType: couponForm.discountType,
        value: Number(couponForm.value),
        minOrderAmount: Number(couponForm.minOrderAmount || 0),
        maxDiscount: Number(couponForm.maxDiscount || 0),
        usageLimit: Number(couponForm.usageLimit || 0),
        expiresAt: couponForm.expiresAt || null,
      });
      showToast("Coupon created.");
      setCouponForm(emptyCoupon);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not create coupon."));
    } finally {
      setCreatingCoupon(false);
    }
  }

  async function handleDeactivateCoupon(id: string) {
    if (!id) return;
    try {
      await deleteCoupon(id);
      showToast("Coupon deactivated.");
      setCoupons((current) =>
        current.map((c) =>
          getRecordId(c) === id ? { ...c, active: false } : c,
        ),
      );
    } catch (err) {
      showToast(getErrorMessage(err, "Could not deactivate coupon."));
    }
  }

  async function handleReturnStatus(id: string, status: string) {
    try {
      setBusyReturnId(id);
      const res = await updateReturnStatusAdmin(id, status);
      const updated = res?.returnRequest as Record<string, unknown> | undefined;
      setReturnsList((current) =>
        current.map((r) =>
          getRecordId(r) === id ? updated || { ...r, status } : r,
        ),
      );
      showToast(`Return status set to ${status}.`);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update return status."));
    } finally {
      setBusyReturnId(null);
    }
  }

  async function handleInspectReturn(id: string, decision: string) {
    try {
      setBusyReturnId(id);
      const res = await inspectReturnAdmin(id, {
        decision,
        restock: decision !== "REJECT",
      });
      const updated = res?.returnRequest as Record<string, unknown> | undefined;
      setReturnsList((current) =>
        current.map((r) => (getRecordId(r) === id && updated ? updated : r)),
      );
      showToast(res?.message || `Return marked ${decision}.`);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not inspect return."));
    } finally {
      setBusyReturnId(null);
    }
  }

  async function handleCreateWarehouse(event: FormEvent) {
    event.preventDefault();
    try {
      setCreatingWarehouse(true);
      const regions = warehouseForm.serviceableRegions
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);

      await createWarehouse({
        code: warehouseForm.code.trim().toUpperCase(),
        name: warehouseForm.name.trim(),
        city: warehouseForm.city.trim(),
        state: warehouseForm.state.trim().toUpperCase(),
        pincode: warehouseForm.pincode.trim(),
        serviceableRegions: regions,
      });

      showToast("Warehouse added.");
      setWarehouseForm(emptyWarehouse);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not add warehouse."));
    } finally {
      setCreatingWarehouse(false);
    }
  }

  async function handleRunSubscriptions() {
    try {
      setRunningBilling(true);
      const res = await processDueSubscriptionsAdmin();
      setBillingResult(res);
      showToast(res?.message || "Subscription billing run complete.");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not run subscription billing."));
    } finally {
      setRunningBilling(false);
    }
  }

  return {
    RETURNS_LIMIT,
    loading,
    error,
    coupons,
    couponForm,
    setCouponForm,
    creatingCoupon,
    handleCreateCoupon,
    handleDeactivateCoupon,
    returnsList,
    returnFilter,
    setReturnFilter,
    returnPage,
    setReturnPage,
    returnsTotal,
    busyReturnId,
    handleReturnStatus,
    handleInspectReturn,
    warehouses,
    warehouseForm,
    setWarehouseForm,
    creatingWarehouse,
    handleCreateWarehouse,
    billingResult,
    runningBilling,
    handleRunSubscriptions,
    refresh: () => setRefreshTick((t) => t + 1),
  };
}
