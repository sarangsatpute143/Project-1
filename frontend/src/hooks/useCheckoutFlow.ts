import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import {
  calculateTax,
  createOrder,
  createPhonePePayment,
  createRazorpayOrder,
  getWalletBalance,
  verifyRazorpayPayment,
} from "../services/api";
import type { SavedAddress, User, WalletBalance } from "../types";
import {
  calculateDelivery,
  formatPhoneWithCountryCode,
  getCartSubtotal,
} from "../utils/format";
import {
  openRazorpayPopup,
  type RazorpaySuccessPayload,
} from "../utils/razorpay";
import useCheckoutCoupon from "./useCheckoutCoupon";
import useCheckoutOtp from "./useCheckoutOtp";
import useCheckoutShipping from "./useCheckoutShipping";

export interface CheckoutFormState {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  notes: string;
  paymentMethod: string;
}

interface SavedLocation {
  fullAddress?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

function readSavedLocation(): SavedLocation | null {
  try {
    return JSON.parse(
      localStorage.getItem("user_location") || "null",
    ) as SavedLocation | null;
  } catch {
    return null;
  }
}

const INITIAL_FORM: CheckoutFormState = {
  name: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "MH",
  pincode: "",
  notes: "",
  paymentMethod: "COD",
};

function buildInitialCheckoutForm(user: User | null): CheckoutFormState {
  const savedLoc = readSavedLocation();
  const addresses = Array.isArray(user?.addresses) ? user.addresses : [];
  const defaultAddr =
    addresses.find((a) => a.isDefault) || addresses[0] || null;

  return {
    ...INITIAL_FORM,
    name: defaultAddr?.fullName || user?.name || "",
    email: user?.email || "",
    phone: defaultAddr?.phone || user?.phone || "",
    address: defaultAddr?.address || savedLoc?.fullAddress || "",
    city: defaultAddr?.city || savedLoc?.city || "",
    state: defaultAddr?.state || savedLoc?.state || INITIAL_FORM.state,
    pincode:
      defaultAddr?.pincode ||
      (/^\d{6}$/.test(String(savedLoc?.pincode || ""))
        ? String(savedLoc?.pincode || "")
        : ""),
  };
}

/**
 * Coordinates checkout form state, wallet loyalty redemption, GST tax preview,
 * and COD / PhonePe / Razorpay order submission using focused checkout sub-hooks.
 */
export default function useCheckoutFlow(user: User | null) {
  const { items, clearCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState<CheckoutFormState>(() =>
    buildInitialCheckoutForm(user),
  );
  const [wallet, setWallet] = useState<WalletBalance | null>(null);
  const [useWalletPoints, setUseWalletPoints] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [taxInfo, setTaxInfo] = useState<{
    totalGst?: number;
    taxAmount?: number;
    totalTax?: number;
    isInterstate?: boolean;
  } | null>(null);
  const [pendingOrder, setPendingOrder] = useState<{
    orderId: string;
    signature: string;
  } | null>(null);

  const subtotal = getCartSubtotal(items);
  const delivery = calculateDelivery(subtotal);

  const otp = useCheckoutOtp(form.phone);
  const coupon = useCheckoutCoupon(subtotal, items);
  const shipping = useCheckoutShipping(form, items);

  const walletPoints = Number(wallet?.points || 0);
  const usableWalletPoints =
    user && walletPoints > 0
      ? Math.min(walletPoints, Math.max(0, subtotal - coupon.couponDiscount))
      : 0;
  const walletDiscount = useWalletPoints ? usableWalletPoints : 0;
  const total =
    Math.max(0, subtotal - coupon.couponDiscount - walletDiscount) + delivery;

  // Fetch GST tax breakdown preview when items or destination state change
  useEffect(() => {
    if (items.length === 0) return;

    let isCancelled = false;

    async function loadTaxPreview() {
      try {
        const taxItems = items.map((item) => ({
          price: Number(item.price || 0),
          quantity: Number(item.qty || 1),
          category: item.category || "General",
        }));
        const res = await calculateTax({
          items: taxItems,
          customerState: form.state || "MH",
          delivery,
        });
        if (!isCancelled) {
          setTaxInfo(res);
        }
      } catch {
        if (!isCancelled) setTaxInfo(null);
      }
    }

    loadTaxPreview();

    return () => {
      isCancelled = true;
    };
  }, [items, form.state, delivery]);

  // Sync saved header location updates into empty checkout address fields
  useEffect(() => {
    function handleLocationUpdated() {
      const savedLoc = readSavedLocation();
      if (!savedLoc) return;
      setForm((prev) => ({
        ...prev,
        address: prev.address || savedLoc.fullAddress || "",
        city: prev.city || savedLoc.city || "",
        state:
          prev.state === "MH" && savedLoc.state ? savedLoc.state : prev.state,
        pincode:
          prev.pincode ||
          (/^\d{6}$/.test(String(savedLoc.pincode || ""))
            ? String(savedLoc.pincode || "")
            : ""),
      }));
    }

    window.addEventListener("mh:location-updated", handleLocationUpdated);
    return () =>
      window.removeEventListener("mh:location-updated", handleLocationUpdated);
  }, []);

  // Load customer loyalty wallet points when signed in
  useEffect(() => {
    if (!user) return;
    let isCancelled = false;

    getWalletBalance()
      .then((res) => {
        if (!isCancelled && res) setWallet(res);
      })
      .catch(() => {});

    return () => {
      isCancelled = true;
    };
  }, [user]);

  const updateField = useCallback(
    (
      event: ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => {
      const { name, value } = event.target;
      setForm((currentForm) => ({ ...currentForm, [name]: value }));
    },
    [],
  );

  const { resetOtp } = otp;
  const updatePhone = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const { name, value } = event.target;
      setForm((currentForm) => ({ ...currentForm, [name]: value }));
      resetOtp();
    },
    [resetOtp],
  );

  const updateAddress = useCallback((address: string) => {
    setForm((currentForm) => ({ ...currentForm, address }));
  }, []);

  const handleSelectSavedAddress = useCallback(
    (addr: SavedAddress | null | undefined) => {
      if (!addr) return;
      setForm((prev) => ({
        ...prev,
        name: addr.fullName || prev.name,
        phone: addr.phone || prev.phone,
        address: addr.address || prev.address,
        city: addr.city || prev.city,
        state: addr.state || prev.state,
        pincode: addr.pincode || prev.pincode,
      }));
      showToast(`Using saved ${addr.label || "delivery"} address.`);
    },
    [showToast],
  );

  async function handleRazorpayPayment(
    orderId: string,
    paymentResponse: RazorpaySuccessPayload,
  ) {
    setBusy(true);

    try {
      const result = await verifyRazorpayPayment({
        orderId,
        ...paymentResponse,
      });

      if (!result.verified) {
        throw new Error(result.message || "Payment verification failed.");
      }

      clearCart();
      navigate("/order-success", {
        state: {
          orderId,
          paymentMethod: "GOOGLE_PAY",
          paid: true,
          order: result.order || null,
        },
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not verify your payment.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function startGooglePayCheckout(orderId: string) {
    const session = await createRazorpayOrder(orderId);
    await openRazorpayPopup({
      keyId: session.keyId,
      amount: session.order.amount,
      currency: session.order.currency || "INR",
      razorpayOrderId: session.order.id,
      orderId,
      customer: {
        name: form.name,
        email: form.email,
        phone: form.phone,
      },
      onSuccess: (paymentResponse) => {
        handleRazorpayPayment(orderId, paymentResponse);
      },
      onDismiss: () => {
        showToast(
          "Payment window closed. Order is pending until payment is completed.",
        );
      },
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (items.length === 0) return;

    setBusy(true);
    setError("");

    const orderItems = items.map((item) => ({
      productId: item._id || item.id,
      name: item.name,
      price: item.price,
      quantity: item.qty,
      ...(item.variantId ? { variantId: item.variantId } : {}),
      ...(item.variantSku ? { variantSku: item.variantSku } : {}),
    }));

    const orderSignature = JSON.stringify({
      orderItems,
      total,
      paymentMethod: form.paymentMethod,
      couponCode: coupon.appliedCoupon?.code || "",
      redeemPoints: walletDiscount,
    });

    const trimmedNotes = form.notes.trim();
    const courierPreference = shipping.selectedRate
      ? `Preferred courier: ${shipping.selectedRate.provider} (${shipping.selectedRate.service})`
      : "";
    const combinedNotes = [trimmedNotes, courierPreference]
      .filter(Boolean)
      .join(" | ");

    const orderDetails = {
      ...form,
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: formatPhoneWithCountryCode(form.phone),
      notes: combinedNotes,
      couponCode: coupon.appliedCoupon?.code || "",
      redeemPoints: walletDiscount,
      items: orderItems,
      subtotal,
      delivery,
      discount: coupon.couponDiscount + walletDiscount,
      total,
    };

    try {
      let order: Record<string, unknown> | null = null;
      let orderId: string | null = null;

      if (
        form.paymentMethod !== "COD" &&
        pendingOrder?.signature === orderSignature &&
        pendingOrder?.orderId
      ) {
        orderId = pendingOrder.orderId;
      } else {
        const result = await createOrder(orderDetails);
        const resolvedOrder = (result.order || result) as Record<
          string,
          unknown
        >;
        order = resolvedOrder;
        const rawId = resolvedOrder?._id || resolvedOrder?.id;
        orderId = rawId ? String(rawId) : null;
        if (orderId && form.paymentMethod !== "COD") {
          setPendingOrder({ orderId, signature: orderSignature });
        }
      }

      if (!orderId) {
        throw new Error("The server did not return an order ID.");
      }

      if (form.paymentMethod === "COD") {
        setPendingOrder(null);
        clearCart();
        navigate("/order-success", {
          state: { orderId, paymentMethod: "COD", order },
        });
        return;
      }

      if (orderId.startsWith("local-")) {
        throw new Error(
          "Online payment requires the backend server. Start the server and try again.",
        );
      }

      if (form.paymentMethod === "PHONEPE") {
        const session = await createPhonePePayment(orderId);
        if (!session.redirectUrl) {
          throw new Error("PhonePe did not return a checkout URL.");
        }
        window.location.assign(session.redirectUrl);
        return;
      }

      if (form.paymentMethod === "GOOGLE_PAY") {
        await startGooglePayCheckout(orderId);
        return;
      }

      throw new Error("Please select a supported payment method.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We could not place your order. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return {
    items,
    form,
    busy,
    error,
    subtotal,
    delivery,
    walletLoaded: Boolean(wallet),
    walletPoints,
    usableWalletPoints,
    useWalletPoints,
    setUseWalletPoints,
    walletDiscount,
    total,
    taxInfo,
    updateField,
    updatePhone,
    updateAddress,
    handleSelectSavedAddress,
    handleSubmit,
    ...otp,
    ...coupon,
    ...shipping,
  };
}
