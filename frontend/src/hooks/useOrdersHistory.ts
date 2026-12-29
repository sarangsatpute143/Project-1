import { useCallback, useEffect, useState } from "react";
import { useToast } from "../context/ToastContext";
import {
  cancelOrder,
  cancelSubscription,
  downloadInvoice,
  getMyOrders,
  getMyReturns,
  getMySubscriptions,
  pauseSubscription,
  requestReturn,
  resumeSubscription,
} from "../services/api";
import type { Order } from "../types";
import { downloadBlobFile } from "../utils/format";

/**
 * Loads customer orders, returns, and subscriptions, and handles
 * invoice PDF downloads, cancellations, return requests, and subscription actions.
 */
export default function useOrdersHistory(isAuthenticated: boolean) {
  const { showToast } = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [returns, setReturns] = useState<unknown[]>([]);
  const [subscriptions, setSubscriptions] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(isAuthenticated);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const reload = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;

    let isCancelled = false;

    async function loadCustomerActivity() {
      try {
        setLoading(true);
        setError("");

        const [ordersRes, returnsRes, subsRes] = await Promise.allSettled([
          getMyOrders(),
          getMyReturns(),
          getMySubscriptions(),
        ]);

        if (isCancelled) return;

        if (ordersRes.status === "fulfilled") {
          setOrders(Array.isArray(ordersRes.value) ? ordersRes.value : []);
        } else {
          setError(ordersRes.reason?.message || "Could not load your orders.");
        }

        if (returnsRes.status === "fulfilled") {
          setReturns(Array.isArray(returnsRes.value) ? returnsRes.value : []);
        }

        if (subsRes.status === "fulfilled") {
          setSubscriptions(
            Array.isArray(subsRes.value) ? subsRes.value : [],
          );
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadCustomerActivity();

    return () => {
      isCancelled = true;
    };
  }, [isAuthenticated, refreshKey]);

  const handleDownloadInvoice = useCallback(
    async (orderId: string) => {
      try {
        setBusyId(orderId);
        const blob = await downloadInvoice(orderId);
        downloadBlobFile(blob, `Invoice-${String(orderId).slice(-8)}.pdf`);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Could not download invoice.",
        );
      } finally {
        setBusyId(null);
      }
    },
    [showToast],
  );

  const handleCancelOrder = useCallback(
    async (orderId: string) => {
      try {
        setBusyId(orderId);
        const res = await cancelOrder(orderId, "Cancelled by customer");
        showToast(res?.message || "Order cancelled.");
        reload();
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Could not cancel order.",
        );
      } finally {
        setBusyId(null);
      }
    },
    [reload, showToast],
  );

  const submitReturnRequest = useCallback(
    async (payload: Record<string, unknown>, orderId: string) => {
      try {
        setBusyId(orderId);
        const res = await requestReturn(payload);
        showToast(res?.message || "Return request submitted.");
        reload();
        return true;
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : "Could not submit return request.",
        );
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [reload, showToast],
  );

  const handleSubscriptionAction = useCallback(
    async (subId: string, action: string) => {
      try {
        setBusyId(subId);
        if (action === "pause") await pauseSubscription(subId);
        else if (action === "resume") await resumeSubscription(subId);
        else await cancelSubscription(subId);
        showToast("Subscription updated.");
        reload();
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Could not update subscription.",
        );
      } finally {
        setBusyId(null);
      }
    },
    [reload, showToast],
  );

  return {
    orders,
    returns,
    subscriptions,
    loading: isAuthenticated && loading,
    error,
    busyId,
    reload,
    handleDownloadInvoice,
    handleCancelOrder,
    submitReturnRequest,
    handleSubscriptionAction,
  };
}
