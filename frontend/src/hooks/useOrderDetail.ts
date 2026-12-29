import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "../context/ToastContext";
import {
  cancelOrder,
  downloadInvoice,
  getOrder,
  initiateOrderPhonePePayment,
  initiateOrderRazorpayPayment,
  verifyOrderRazorpayPayment,
} from "../services/api";
import { subscribeSocket } from "../services/socketClient";
import type { Order } from "../types";
import { downloadBlobFile } from "../utils/format";
import { openRazorpayPopup } from "../utils/razorpay";

interface SocketOrderPayload {
  orderId?: string;
  status?: string;
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  updatedAt?: string;
  note?: string;
}

/**
 * Loads a single order by ID, listens for live Socket.IO status updates,
 * and exposes invoice download, cancellation, and online payment retry actions.
 */
export default function useOrderDetail(id?: string) {
  const { showToast } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState("");
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const showToastRef = useRef(showToast);
  useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);

  const reload = useCallback(() => {
    setReloadTick((tick) => tick + 1);
  }, []);

  // Fetch initial order details
  useEffect(() => {
    if (!id) return undefined;

    let isCancelled = false;

    async function loadOrder() {
      try {
        setLoading(true);
        setError("");
        setErrorStatus(null);
        const data = await getOrder(id as string);
        if (!isCancelled) {
          setOrder(data);
        }
      } catch (err) {
        if (!isCancelled) {
          const message =
            err instanceof Error
              ? err.message
              : "Could not load order details.";
          const status =
            err && typeof err === "object" && "status" in err
              ? Number(err.status) || null
              : null;
          setError(message);
          setErrorStatus(status);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadOrder();

    return () => {
      isCancelled = true;
    };
  }, [id, reloadTick]);

  // Listen for live order status and courier tracking updates via Socket.IO
  useEffect(() => {
    if (!id || String(id).startsWith("local-")) return undefined;

    return subscribeSocket({
      joinEvent: "track:order",
      joinPayload: String(id),
      listeners: {
        "order:status_changed": (rawPayload) => {
          const payload = rawPayload as SocketOrderPayload;
          if (String(payload?.orderId) !== String(id)) return;

          setOrder((current) => {
            if (!current) return current;

            const nextHistory = Array.isArray(current.statusHistory)
              ? [...current.statusHistory]
              : [];
            const latest = nextHistory.at(-1);
            const isDuplicate =
              latest?.status === payload.status &&
              latest?.changedAt === payload.updatedAt;

            if (payload.status && !isDuplicate) {
              nextHistory.push({
                status: payload.status,
                changedAt: payload.updatedAt || new Date().toISOString(),
                note: payload.note || "Live order update",
              });
            }

            return {
              ...current,
              status: payload.status || current.status,
              carrier: payload.carrier ?? current.carrier,
              trackingNumber: payload.trackingNumber ?? current.trackingNumber,
              trackingUrl: payload.trackingUrl ?? current.trackingUrl,
              statusHistory: nextHistory,
            };
          });

          if (payload?.status) {
            showToastRef.current(`Live update: order is now ${payload.status}.`);
          }
        },
      },
    });
  }, [id]);

  const handleDownloadInvoice = useCallback(async () => {
    if (!order || !id) return;
    const orderId = String(order._id || order.id || id);

    try {
      setBusy(true);
      const blob = await downloadInvoice(orderId);
      downloadBlobFile(blob, `Invoice-${orderId.slice(-8)}.pdf`);
      showToast("Invoice PDF downloaded.");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not download invoice.",
      );
    } finally {
      setBusy(false);
    }
  }, [order, id, showToast]);

  const handleCancelOrder = useCallback(async () => {
    if (!order || !id) return;
    const orderId = String(order._id || order.id || id);

    try {
      setBusy(true);
      const res = await cancelOrder(orderId, "Cancelled by customer");
      showToast(res?.message || "Order cancelled.");
      reload();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not cancel order.",
      );
    } finally {
      setBusy(false);
    }
  }, [order, id, reload, showToast]);

  const handleCompletePayment = useCallback(async () => {
    if (!order || !id) return;
    const orderId = String(order._id || order.id || id);

    try {
      setBusy(true);

      if (order.paymentMethod === "PHONEPE") {
        const session = await initiateOrderPhonePePayment(orderId);
        if (!session?.redirectUrl) {
          throw new Error("PhonePe did not return a checkout URL.");
        }
        window.location.assign(session.redirectUrl);
        return;
      }

      if (order.paymentMethod === "GOOGLE_PAY") {
        const session = await initiateOrderRazorpayPayment(orderId);
        const razorpayOrderId = session.razorpayOrderId || session.order?.id;
        const amount = session.amount ?? session.order?.amount ?? 0;

        await openRazorpayPopup({
          keyId: session.keyId,
          amount,
          currency: session.currency || session.order?.currency || "INR",
          razorpayOrderId: razorpayOrderId || "",
          orderId,
          customer: {
            name: order.name,
            email: order.email,
            phone: order.phone,
          },
          onSuccess: async (paymentResponse) => {
            try {
              setBusy(true);
              const res = await verifyOrderRazorpayPayment(
                orderId,
                paymentResponse,
              );
              if (res?.order) {
                setOrder(res.order);
              } else {
                reload();
              }
              showToast(res?.message || "Payment verified successfully!");
            } catch (verifyErr) {
              showToast(
                verifyErr instanceof Error
                  ? verifyErr.message
                  : "Could not verify Razorpay payment.",
              );
            } finally {
              setBusy(false);
            }
          },
          onDismiss: () => {
            showToast("Payment window closed. Order remains pending payment.");
          },
        });
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not initiate payment.",
      );
    } finally {
      setBusy(false);
    }
  }, [order, id, reload, showToast]);

  return {
    order,
    loading: Boolean(id) && loading,
    error,
    errorStatus,
    busy,
    reload,
    handleDownloadInvoice,
    handleCancelOrder,
    handleCompletePayment,
  };
}
