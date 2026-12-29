const RAZORPAY_SCRIPT_ID = "markethub-razorpay-checkout";
const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

export interface RazorpaySuccessPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayPopupOptions {
  keyId: string;
  amount: number;
  currency?: string;
  razorpayOrderId: string;
  orderId: string;
  customer?: { name?: string; email?: string; phone?: string };
  onSuccess: (response: RazorpaySuccessPayload) => void;
  onDismiss?: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

/**
 * Dynamically loads the Razorpay Checkout SDK script once in the browser.
 */
export function loadRazorpayCheckout(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve();
      return;
    }

    let script = document.getElementById(
      RAZORPAY_SCRIPT_ID,
    ) as HTMLScriptElement | null;

    if (script) {
      script.addEventListener(
        "load",
        () => {
          if (window.Razorpay) resolve();
          else reject(new Error("Razorpay did not initialize."));
        },
        { once: true },
      );
      script.addEventListener(
        "error",
        () => reject(new Error("Could not load Razorpay Checkout.")),
        { once: true },
      );
      return;
    }

    script = document.createElement("script");
    script.id = RAZORPAY_SCRIPT_ID;
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      if (window.Razorpay) resolve();
      else reject(new Error("Razorpay did not initialize."));
    };
    script.onerror = () => {
      reject(new Error("Could not load Razorpay Checkout."));
    };

    document.body.appendChild(script);
  });
}

/**
 * Loads the Razorpay SDK and opens the Google Pay / UPI payment modal for an order.
 */
export async function openRazorpayPopup({
  keyId,
  amount,
  currency = "INR",
  razorpayOrderId,
  orderId,
  customer = {},
  onSuccess,
  onDismiss,
}: RazorpayPopupOptions): Promise<void> {
  await loadRazorpayCheckout();
  if (!window.Razorpay) {
    throw new Error("Razorpay did not initialize.");
  }

  const checkout = new window.Razorpay({
    key: keyId,
    amount,
    currency,
    name: "MarketHub Store",
    description: `Order ${orderId} - Google Pay / UPI`,
    order_id: razorpayOrderId,
    prefill: {
      name: customer.name || "",
      email: customer.email || "",
      contact: customer.phone || "",
    },
    method: {
      upi: true,
      card: false,
      netbanking: false,
      wallet: false,
      emi: false,
      paylater: false,
    },
    notes: {
      markethubOrderId: String(orderId),
    },
    handler: onSuccess,
    modal: {
      ondismiss: onDismiss,
    },
    theme: {
      color: "#0c831f",
    },
  });

  checkout.open();
}
