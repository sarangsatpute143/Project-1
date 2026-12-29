import type { Order, PaginationMeta, Product } from "../types";
import {
  getCloudinarySrcSet,
  getCloudinaryThumbnail,
  getCloudinaryUrl,
  getOptimizedImageUrl,
  isCloudinaryUrl,
  uploadToCloudinaryDirect,
} from "../utils/cloudinary";
import { downloadBlobFile } from "../utils/format";
import {
  API_URL,
  DEMO_MODE,
  del,
  getLocalOrders,
  getLocalProduct,
  getLocalProducts,
  patch,
  post,
  put,
  request,
  toQueryString,
  type ApiError,
} from "./apiClient";

/* ==========================================================================
   ADMIN DASHBOARD, PRODUCTS & ORDERS
   ========================================================================== */

export async function getAdminData() {
  try {
    return await request<{
      stats: { orders: number; products: number; revenue: number };
      orders: Order[];
    }>("/admin/summary");
  } catch (error) {
    if (!DEMO_MODE) throw error;
    const orders = getLocalOrders();
    const products = getLocalProduct();
    const revenue = orders.reduce(
      (sum, order) => sum + Number(order.total || 0),
      0,
    );
    return {
      stats: {
        products: products.length,
        orders: orders.length,
        revenue,
      },
      orders,
      products: products.length,
      revenue,
    };
  }
}
export const getAdminSummary = getAdminData;

export async function getOrdersPage(
  params: Record<string, unknown> = {},
): Promise<{ orders: Order[]; pagination: PaginationMeta }> {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Number(params.limit) || 10);

  try {
    const query = toQueryString({ ...params, page, limit });
    const data = await request<
      Order[] | { orders?: Order[]; pagination?: PaginationMeta }
    >(`/orders${query}`);
    const orders = Array.isArray(data) ? data : data.orders || [];
    const pagination =
      (!Array.isArray(data) && data.pagination) || {
        total: orders.length,
        page,
        pages: Math.max(1, Math.ceil(orders.length / limit)),
        limit,
      };
    return { orders, pagination };
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    const all = getLocalOrders();
    const status = String(params.status || "").trim();
    const filtered = status
      ? all.filter((item) => item.status === status)
      : all;
    const start = (page - 1) * limit;
    return {
      orders: filtered.slice(start, start + limit),
      pagination: {
        total: filtered.length,
        page,
        pages: Math.max(1, Math.ceil(filtered.length / limit)),
        limit,
      },
    };
  }
}

export async function getAdminOrders(): Promise<Order[]> {
  try {
    const data = await request<Order[] | { orders?: Order[] }>(
      "/admin/orders",
    );
    return Array.isArray(data) ? data : data.orders || [];
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) {
      throw error;
    }
    return getLocalOrders();
  }
}

export async function saveProduct(product: Product): Promise<Product> {
  const id = String(product._id ?? "");
  const isEdit = Boolean(id) && !id.startsWith("local-");

  try {
    // Use /products routes so multi-image arrays and server cache invalidation run
    const data = await request<Product | { product?: Product }>(
      isEdit ? `/products/${encodeURIComponent(id)}` : "/products",
      {
        method: isEdit ? "PUT" : "POST",
        body: JSON.stringify(product),
      },
    );

    return (data as { product?: Product }).product || (data as Product);
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;

    const products = getLocalProducts();
    const savedProduct: Product = {
      ...product,
      _id: product._id || `local-${Date.now()}`,
    };

    const exists = products.some((item) => item._id === savedProduct._id);

    const updatedProducts = exists
      ? products.map((item) =>
          item._id === savedProduct._id ? savedProduct : item,
        )
      : [savedProduct, ...products];

    localStorage.setItem("mh_products", JSON.stringify(updatedProducts));
    localStorage.setItem("mh_product", JSON.stringify(updatedProducts));
    return savedProduct;
  }
}

export async function deleteProduct(id: string) {
  try {
    return await request(`/products/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) {
      throw error;
    }
    const products = getLocalProduct();
    const remainingProducts = products.filter(
      (product) => String(product._id) !== String(id),
    );
    localStorage.setItem("mh_products", JSON.stringify(remainingProducts));
    localStorage.setItem("mh_product", JSON.stringify(remainingProducts));
    return { success: true };
  }
}

export interface OrderStatusUpdatePayload {
  status?: string;
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  note?: string;
}

export async function updateOrderStatus(
  id: string,
  statusOrUpdate: string | OrderStatusUpdatePayload,
) {
  const payload: OrderStatusUpdatePayload =
    typeof statusOrUpdate === "string"
      ? { status: statusOrUpdate }
      : { ...statusOrUpdate };

  try {
    // /orders/:id/status records statusHistory, tracking info, and broadcasts Socket.IO updates
    return await patch<{ order?: Order }>(
      `/orders/${encodeURIComponent(id)}/status`,
      payload,
    );
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) {
      throw error;
    }

    const orders = getLocalOrders();
    const order = orders.find((item) => String(item._id) === String(id));

    if (!order) {
      throw error;
    }

    order.status = payload.status || order.status;
    if (payload.carrier !== undefined) order.carrier = payload.carrier;
    if (payload.trackingNumber !== undefined) {
      order.trackingNumber = payload.trackingNumber;
    }
    if (payload.trackingUrl !== undefined) {
      order.trackingUrl = payload.trackingUrl;
    }
    if (!Array.isArray(order.statusHistory)) {
      order.statusHistory = [];
    }
    order.statusHistory.push({
      status: order.status,
      changedAt: new Date().toISOString(),
      note: payload.note || "Updated in demo mode",
    });
    localStorage.setItem("mh_orders", JSON.stringify(orders));
    return { order };
  }
}

/* ==========================================================================
   OPERATIONS: COUPONS, RETURNS, WAREHOUSES, SUBSCRIPTIONS, STAFF & AUDIT
   ========================================================================== */

export async function getAdminCoupons() {
  const data = await request<unknown[] | { coupons?: unknown[] }>("/coupons");
  return Array.isArray(data) ? data : data.coupons || [];
}

export async function createCoupon(coupon: Record<string, unknown>) {
  return post("/coupons", coupon);
}

export async function deleteCoupon(id: string) {
  return del(`/coupons/${encodeURIComponent(id)}`);
}

export async function getWarehouses() {
  const data = await request<unknown[] | { warehouses?: unknown[] }>(
    "/warehouses",
  );
  return Array.isArray(data) ? data : data.warehouses || [];
}

export async function findFulfillmentRoute(data: Record<string, unknown>) {
  return post("/warehouses/route", data);
}

export async function createWarehouse(data: Record<string, unknown>) {
  return post("/warehouses", data);
}

export async function getReturnsPageAdmin(
  params: Record<string, unknown> = {},
) {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Number(params.limit) || 10);
  const query = toQueryString({ ...params, page, limit });
  const data = await request<
    unknown[] | { returns?: unknown[]; total?: number; page?: number; limit?: number }
  >(`/returns/admin/all${query}`);
  const returns = Array.isArray(data) ? data : data.returns || [];
  return {
    returns,
    total: !Array.isArray(data) ? data.total ?? returns.length : returns.length,
    page: !Array.isArray(data) ? data.page ?? page : page,
    limit: !Array.isArray(data) ? data.limit ?? limit : limit,
  };
}

export async function getAllReturnsAdmin() {
  const data = await request<unknown[] | { returns?: unknown[] }>(
    "/returns/admin/all",
  );
  return Array.isArray(data) ? data : data.returns || [];
}

export async function updateReturnStatusAdmin(id: string, status: string) {
  return put<{ returnRequest?: unknown }>(
    `/returns/admin/${encodeURIComponent(id)}/status`,
    { status },
  );
}

export async function inspectReturnAdmin(
  id: string,
  data: Record<string, unknown>,
) {
  return post<{ returnRequest?: unknown; message?: string }>(
    `/returns/admin/${encodeURIComponent(id)}/inspect`,
    data,
  );
}

export async function getAdminSubscriptionsPage(
  params: Record<string, unknown> = {},
) {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Number(params.limit) || 10);
  const query = toQueryString({ ...params, page, limit });
  const data = await request<{
    subscriptions?: unknown[];
    total?: number;
    page?: number;
    pages?: number;
    limit?: number;
  }>(`/subscriptions/admin/all${query}`);

  const subscriptions = Array.isArray(data.subscriptions)
    ? data.subscriptions
    : [];
  return {
    subscriptions,
    total: data.total ?? subscriptions.length,
    page: data.page ?? page,
    pages:
      data.pages ??
      (Math.ceil((data.total ?? subscriptions.length) / limit) || 1),
    limit: data.limit ?? limit,
  };
}

export async function processDueSubscriptionsAdmin() {
  return post<{ message?: string }>("/subscriptions/admin/process-due");
}

export async function listStaff() {
  const data = await request<unknown[] | { staff?: unknown[] }>("/admin/staff");
  return Array.isArray(data) ? data : data.staff || [];
}

export async function updateStaffRole(id: string, role: string) {
  return put<{ message?: string }>(
    `/admin/staff/${encodeURIComponent(id)}/role`,
    { role },
  );
}

export async function getAuditLogs(params: Record<string, unknown> = {}) {
  const query = toQueryString(params);
  const data = await request<unknown[] | { logs?: unknown[] }>(
    `/admin/audit-logs${query}`,
  );
  return Array.isArray(data) ? data : data.logs || [];
}

export async function getAuditLogsPage(params: Record<string, unknown> = {}) {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Number(params.limit) || 15);
  const query = toQueryString({ ...params, page, limit });
  const data = await request<
    unknown[] | { logs?: unknown[]; total?: number; page?: number; limit?: number }
  >(`/admin/audit-logs${query}`);
  const logs = Array.isArray(data) ? data : data.logs || [];
  return {
    logs,
    total: !Array.isArray(data) ? data.total ?? logs.length : logs.length,
    page: !Array.isArray(data) ? data.page ?? page : page,
    limit: !Array.isArray(data) ? data.limit ?? limit : limit,
  };
}

/* ==========================================================================
   ANALYTICS & EXPORTS
   ========================================================================== */

export async function getRevenueAnalytics(params: Record<string, unknown> = {}) {
  const query = toQueryString(params);
  return request<{
    summary?: {
      totalRevenue: number;
      totalOrders: number;
      averageOrderValue: number;
    };
    chartData?: Array<{ date: string; revenue: number; orders: number }>;
  }>(`/admin/analytics/revenue${query}`);
}

export async function getTopProductsAnalytics() {
  const data = await request<unknown[] | { products?: unknown[] }>(
    "/admin/analytics/top-products",
  );
  return Array.isArray(data) ? data : data.products || [];
}

export async function getLowStockAlerts(threshold = 5) {
  const query = toQueryString({ threshold });
  const data = await request<unknown[] | { alerts?: unknown[] }>(
    `/admin/analytics/low-stock${query}`,
  );
  return Array.isArray(data) ? data : data.alerts || [];
}

export async function getAbandonedCartsReport() {
  return request<{
    message?: string;
    found?: number;
    emailsDispatched?: number;
  }>("/admin/analytics/abandoned-carts");
}

export async function downloadAdminCsv(path: string, filename: string) {
  const token = localStorage.getItem("mh_token");
  const headers: Record<string, string> = token
    ? { Authorization: `Bearer ${token}` }
    : {};
  const response = await fetch(`${API_URL}${path}`, { headers });

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(data.message || "Failed to export CSV.");
  }

  const blob = await response.blob();
  downloadBlobFile(blob, filename);
}

export function getExportOrdersCsvUrl(): string {
  return `${API_URL}/admin/analytics/orders/export.csv`;
}

export async function downloadOrdersCsv() {
  return downloadAdminCsv(
    "/admin/analytics/orders/export.csv",
    `markethub-orders-${Date.now()}.csv`,
  );
}

/* ==========================================================================
   MEDIA UPLOADS, BATCH CATALOG & INTEGRATIONS
   ========================================================================== */

export {
  isCloudinaryUrl,
  getCloudinaryUrl,
  getOptimizedImageUrl,
  getCloudinaryThumbnail,
  getCloudinarySrcSet,
  uploadToCloudinaryDirect,
};

export async function uploadImage(
  fileOrFormData: File | Blob | FormData,
  folder = "markethub/products",
  options: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  let file: File | Blob | null = null;
  let body: FormData;

  if (typeof FormData !== "undefined" && fileOrFormData instanceof FormData) {
    body = fileOrFormData;
    const entry = fileOrFormData.get("image") || fileOrFormData.get("file");
    file = entry instanceof Blob ? entry : null;
  } else if (fileOrFormData instanceof Blob) {
    file = fileOrFormData;
    body = new FormData();
    body.append("image", fileOrFormData);
    if (folder) body.append("folder", folder);
  } else {
    body = new FormData();
  }

  if (
    options.direct === true &&
    file &&
    (file instanceof File || file instanceof Blob)
  ) {
    return uploadToCloudinaryDirect(file, { folder, ...options });
  }

  try {
    return await request("/admin/upload", {
      method: "POST",
      body,
    });
  } catch (err) {
    const backendError = err as ApiError;
    const env =
      typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env
        : ({} as Record<string, string | undefined>);
    const uploadPreset = env.VITE_CLOUDINARY_UPLOAD_PRESET;
    if (
      file &&
      (file instanceof File || file instanceof Blob) &&
      uploadPreset
    ) {
      try {
        return await uploadToCloudinaryDirect(file, { folder, ...options });
      } catch {
        // Fall through to demo preview fallback
      }
    }

    if (DEMO_MODE || !backendError.status) {
      if (file && (file instanceof File || file instanceof Blob)) {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            resolve({
              message: "Image loaded in local preview mode.",
              storage: "local-preview",
              url: reader.result,
              public_id: `preview-${Date.now()}`,
              filename: file instanceof File ? file.name : "preview.jpg",
              size: file.size,
            });
          };
          reader.onerror = () => {
            reject(backendError);
          };
          reader.readAsDataURL(file);
        });
      }
    }

    throw backendError;
  }
}

function extractCloudinaryPublicId(urlOrId?: string | null): string {
  const value = String(urlOrId || "").trim();
  if (!value || !isCloudinaryUrl(value)) return value;
  const match = value.match(
    /\/upload\/(?:[a-z]_[^/]+\/)*(?:v\d+\/)?(.+?)(?:\.[a-z0-9]+)?$/i,
  );
  return match?.[1] || "";
}

export async function deleteUploadedImage(publicIdOrUrl: string) {
  const public_id = extractCloudinaryPublicId(publicIdOrUrl);
  if (!public_id) return null;
  return del("/admin/upload", { public_id });
}

export async function importProductsCsv(fileOrText: string | File | Blob) {
  const csvData =
    typeof fileOrText === "string"
      ? fileOrText
      : typeof File !== "undefined" &&
          (fileOrText instanceof File || fileOrText instanceof Blob)
        ? await fileOrText.text()
        : "";

  return post<{ message?: string }>("/admin/products/import-csv", { csvData });
}

export function getExportProductsCsvUrl(): string {
  return `${API_URL}/admin/products/export-csv`;
}

export async function downloadProductsCsv() {
  return downloadAdminCsv(
    "/admin/products/export-csv",
    `markethub-catalog-${Date.now()}.csv`,
  );
}

export async function bulkUpdateProducts(updates: Record<string, unknown>) {
  return patch<{ message?: string }>("/admin/products/bulk-update", updates);
}

export async function getMapConfig() {
  return request<{ mapsApiKey?: string; configured?: boolean }>(
    "/integrations/maps-config",
  );
}

export async function getIntegrationStatus() {
  return request<{ integrations?: Record<string, boolean> }>(
    "/integrations/status",
  );
}
