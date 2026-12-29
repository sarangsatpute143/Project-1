import type { Order, ShippingRate } from "../types";
import {
  API_URL,
  DEMO_MODE,
  del,
  getLocalCart,
  getLocalOrders,
  patch,
  post,
  put,
  request,
  saveLocalCart,
  type ApiError,
} from "./apiClient";

/* ==========================================================================
   CART (/api/cart)
   ========================================================================== */

export async function getCart() {
  try {
    const data = await request<{ cart?: { items?: unknown[] }; items?: unknown[] }>(
      "/cart",
    );
    return data.cart || data;
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    return { items: getLocalCart() };
  }
}

export async function addToCart(
  productId: string,
  quantity = 1,
  variantId: string | null = null,
) {
  try {
    return await post("/cart/items", { productId, quantity, variantId });
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    const items = getLocalCart();
    const existing = items.find(
      (i) => i.productId === productId && i.variantId === variantId,
    );
    if (existing) {
      existing.quantity += quantity;
    } else {
      items.push({ productId, quantity, variantId });
    }
    saveLocalCart(items);
    return { items };
  }
}

export async function updateCartItem(
  productId: string,
  quantity: number,
  variantId: string | null = null,
) {
  try {
    return await put(`/cart/items/${encodeURIComponent(productId)}`, {
      quantity,
      variantId,
    });
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    const items = getLocalCart();
    const item = items.find(
      (i) => i.productId === productId && i.variantId === variantId,
    );
    if (item) {
      item.quantity = quantity;
    }
    saveLocalCart(items);
    return { items };
  }
}

export async function removeFromCart(
  productId: string,
  variantId: string | null = null,
) {
  try {
    const variantQuery = variantId
      ? `?variantId=${encodeURIComponent(variantId)}`
      : "";
    return await del(
      `/cart/items/${encodeURIComponent(productId)}${variantQuery}`,
    );
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    const items = getLocalCart().filter(
      (i) =>
        !(
          i.productId === productId &&
          (variantId === null || i.variantId === variantId)
        ),
    );
    saveLocalCart(items);
    return { items };
  }
}

export async function clearCart() {
  try {
    return await del("/cart");
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    saveLocalCart([]);
    return { items: [] };
  }
}

/* ==========================================================================
   ORDERS & CHECKOUT (/api/orders)
   ========================================================================== */

export async function createOrder(
  order: Record<string, unknown>,
): Promise<{ order?: Order } & Partial<Order>> {
  try {
    return await post("/orders", order);
  } catch (err) {
    const error = err as ApiError;
    if (order.paymentMethod !== "COD" || !DEMO_MODE || error.status) {
      throw error;
    }
    const localOrder = {
      ...(order as unknown as Order),
      _id: `MH${Date.now().toString().slice(-8)}`,
      status: "Received",
      paymentStatus: "Pending",
      createdAt: new Date().toISOString(),
    };
    const orders = getLocalOrders();
    orders.unshift(localOrder);
    localStorage.setItem("mh_orders", JSON.stringify(orders));
    return { order: localOrder };
  }
}

export async function getMyOrders(): Promise<Order[]> {
  try {
    const data = await request<Order[] | { orders?: Order[] }>("/orders/my");
    return Array.isArray(data) ? data : data.orders || [];
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    return getLocalOrders();
  }
}

export async function getOrder(id: string): Promise<Order> {
  try {
    const data = await request<Order | { order?: Order }>(
      `/orders/${encodeURIComponent(id)}`,
    );
    return (data as { order?: Order }).order || (data as Order);
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    const orders = getLocalOrders();
    const found = orders.find((o) => String(o._id) === String(id));
    if (found) return found;
    throw error;
  }
}

export async function cancelOrder(id: string, reason = "") {
  return post<{ message?: string; order?: Order }>(
    `/orders/${encodeURIComponent(id)}/cancel`,
    { reason },
  );
}

export async function refundOrder(id: string, data: Record<string, unknown> = {}) {
  return post<{ message?: string; order?: Order }>(
    `/orders/${encodeURIComponent(id)}/refund`,
    data,
  );
}

export function getInvoicePdfUrl(id: string): string {
  return `${API_URL}/orders/${encodeURIComponent(id)}/invoice.pdf`;
}

export async function downloadInvoice(id: string): Promise<Blob> {
  const token = localStorage.getItem("mh_token");
  const headers: Record<string, string> = token
    ? { Authorization: `Bearer ${token}` }
    : {};
  const response = await fetch(getInvoicePdfUrl(id), { headers });
  if (!response.ok) {
    throw new Error("Failed to download invoice PDF.");
  }
  return response.blob();
}

export async function initiateOrderPhonePePayment(id: string) {
  return post<{ redirectUrl?: string; merchantOrderId?: string }>(
    `/orders/${encodeURIComponent(id)}/pay/phonepe`,
  );
}

export async function verifyOrderPhonePePayment(id: string) {
  return post<{ success?: boolean; message?: string; order?: Order }>(
    `/orders/${encodeURIComponent(id)}/pay/phonepe/verify`,
  );
}

export async function initiateOrderRazorpayPayment(id: string) {
  return post<{
    razorpayOrderId?: string;
    keyId: string;
    amount?: number;
    currency?: string;
    order?: { id: string; amount: number; currency: string };
  }>(`/orders/${encodeURIComponent(id)}/pay/razorpay`);
}

export async function verifyOrderRazorpayPayment(
  id: string,
  details: unknown,
) {
  return post<{ success?: boolean; message?: string; order?: Order }>(
    `/orders/${encodeURIComponent(id)}/pay/razorpay/verify`,
    details,
  );
}

/* ==========================================================================
   PAYMENT GATEWAYS (/api/payments)
   ========================================================================== */

export async function createPhonePePayment(orderId: string) {
  return post<{ redirectUrl?: string; merchantOrderId?: string }>(
    "/payments/phonepe/create",
    { orderId },
  );
}

export async function verifyPhonePePayment(orderId: string) {
  return request<{ paid?: boolean; message?: string; order?: Order }>(
    `/payments/phonepe/status/${encodeURIComponent(orderId)}`,
  );
}

export async function createRazorpayOrder(orderId: string) {
  return post<{
    keyId: string;
    order: { id: string; amount: number; currency: string };
  }>("/payments/razorpay/create", { orderId });
}

export async function verifyRazorpayPayment(
  details: { details?: unknown } & Record<string, unknown>,
) {
  return post<{ verified?: boolean; message?: string; order?: Order }>(
    "/payments/razorpay/verify",
    details.details || details,
  );
}

/* ==========================================================================
   COUPONS, SHIPPING & TAX
   ========================================================================== */

export async function applyCoupon(
  code: string,
  subtotal: number,
  items: unknown[] = [],
) {
  try {
    return await post<{
      valid: boolean;
      discount: number;
      coupon?: { code: string };
      message?: string;
    }>("/coupons/apply", { code, subtotal, items });
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    const cleanCode = String(code || "")
      .trim()
      .toUpperCase();
    if (cleanCode === "WELCOME10") {
      const discount = Math.round((Number(subtotal || 0) * 10) / 100);
      return {
        valid: true,
        discount,
        coupon: { code: "WELCOME10", discountType: "percentage", value: 10 },
        message: "Coupon applied successfully!",
      };
    }
    throw error;
  }
}

export async function checkPincode(pincode: string) {
  return request<{
    serviceable: boolean;
    city?: string;
    zone?: string;
    estimatedDeliveryDate?: string;
    message?: string;
  }>(`/shipping/check-pincode/${encodeURIComponent(pincode)}`);
}

export async function calculateTax(data: Record<string, unknown>) {
  return post<{
    totalGst?: number;
    taxAmount?: number;
    totalTax?: number;
    isInterstate?: boolean;
  }>("/shipping/calculate-tax", data);
}

export async function getShippingRates(
  toAddress: Record<string, unknown>,
  items: unknown[],
) {
  return post<{ rates?: ShippingRate[] }>("/integrations/shipping/rates", {
    toAddress,
    items,
  });
}

/* ==========================================================================
   RETURNS & SUBSCRIPTIONS (CUSTOMER)
   ========================================================================== */

export async function requestReturn(data: Record<string, unknown>) {
  return post<{ message?: string }>("/returns/request", data);
}

export async function getMyReturns() {
  const data = await request<unknown[] | { returns?: unknown[] }>(
    "/returns/my-returns",
  );
  return Array.isArray(data) ? data : data.returns || [];
}

export async function getReturn(id: string) {
  const data = await request<{ returnRequest?: unknown }>(
    `/returns/${encodeURIComponent(id)}`,
  );
  return data.returnRequest || data;
}

export async function createSubscription(data: Record<string, unknown>) {
  return post("/subscriptions", data);
}

export async function getMySubscriptions() {
  const data = await request<unknown[] | { subscriptions?: unknown[] }>(
    "/subscriptions/my-subscriptions",
  );
  return Array.isArray(data) ? data : data.subscriptions || [];
}

export async function pauseSubscription(id: string) {
  return patch(`/subscriptions/${encodeURIComponent(id)}/pause`);
}

export async function resumeSubscription(id: string) {
  return patch(`/subscriptions/${encodeURIComponent(id)}/resume`);
}

export async function cancelSubscription(id: string) {
  return del(`/subscriptions/${encodeURIComponent(id)}`);
}
