import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "../../context/ToastContext";
import useProducts from "../../hooks/useProduct";
import {
  deleteProduct,
  deleteUploadedImage,
  getAdminData,
  isCloudinaryUrl,
  saveProduct,
  updateOrderStatus,
  uploadImage,
} from "../../services/api";
import { subscribeSocket } from "../../services/socketClient";
import type { Order, Product } from "../../types";
import { money } from "../../utils/format";
import { getErrorMessage, getRecordId } from "./adminHelpers";

/**
 * Converts ProductEditor FormData (with new image files) into a JSON payload.
 */
async function buildProductPayload(
  productInput: FormData | Product,
  onProgress?: (percent: number) => void,
) {
  if (!(productInput instanceof FormData)) {
    return productInput;
  }

  let existingImages: string[] = [];
  const rawExisting = productInput.get("existingImages");

  if (typeof rawExisting === "string" && rawExisting) {
    try {
      const parsed = JSON.parse(rawExisting);
      if (Array.isArray(parsed)) {
        existingImages = parsed.filter(Boolean);
      }
    } catch {
      existingImages = [];
    }
  }

  const newFiles = productInput
    .getAll("images")
    .filter((entry): entry is File => entry instanceof File);

  const uploadedUrls: string[] = [];
  if (newFiles.length > 0) {
    onProgress?.(0);
    for (let i = 0; i < newFiles.length; i += 1) {
      const result = await uploadImage(newFiles[i]);
      if (typeof result?.url === "string" && result.url) {
        uploadedUrls.push(result.url);
      }
      onProgress?.(Math.round(((i + 1) / newFiles.length) * 100));
    }
  }

  const allImages = [...existingImages, ...uploadedUrls];
  const id = productInput.get("_id");

  return {
    ...(id ? { _id: String(id) } : {}),
    name: String(productInput.get("name") || "").trim(),
    description: String(productInput.get("description") || "").trim(),
    category: String(productInput.get("category") || "").trim(),
    price: Number(productInput.get("price") || 0),
    compareAt: Number(productInput.get("compareAt") || 0),
    stock: Number(productInput.get("stock") || 0),
    badge: String(productInput.get("badge") || "").trim(),
    image: allImages[0] || "",
    images: allImages,
  };
}

/**
 * Manages Admin Dashboard summary data, live Socket.IO notifications,
 * product CRUD operations, and order status updates.
 */
export default function useAdminDashboard(canWriteProducts: boolean, canUpdateOrders: boolean) {
  const { products, error: productFetchError, reload } = useProducts({ limit: 5 });
  const { showToast } = useToast();

  const showToastRef = useRef(showToast);
  const deletingIdsRef = useRef(new Set<string>());

  useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);

  const [dashboard, setDashboard] = useState<{
    stats: { orders: number; products: number; revenue: number };
    orders: Order[];
  }>({
    stats: { orders: 0, products: 0, revenue: 0 },
    orders: [],
  });
  const [adminLoading, setAdminLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [productsRefreshKey, setProductsRefreshKey] = useState(0);
  const [ordersRefreshKey, setOrdersRefreshKey] = useState(0);

  // Modal & action state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [variantProduct, setVariantProduct] = useState<Product | null>(null);
  const [pendingDeleteProduct, setPendingDeleteProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    async function loadDashboard() {
      try {
        setAdminLoading(true);
        setDashboardError("");
        const data = await getAdminData();
        if (isCancelled) return;

        setDashboard({
          stats: {
            orders: data?.stats?.orders ?? 0,
            products: data?.stats?.products ?? 0,
            revenue: data?.stats?.revenue ?? 0,
          },
          orders: Array.isArray(data?.orders) ? data.orders : [],
        });
      } catch (err) {
        if (isCancelled) return;
        const message = getErrorMessage(err, "Could not load dashboard.");
        setDashboardError(message);
        showToastRef.current(message);
      } finally {
        if (!isCancelled) {
          setAdminLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      isCancelled = true;
    };
  }, [refreshKey]);

  // Real-time WebSocket stream for incoming orders, status updates & low-stock alerts
  useEffect(() => {
    return subscribeSocket({
      joinEvent: "join:admin",
      listeners: {
        "order:created": (payload) => {
          const shortId = String(payload?.orderId || "").slice(-8);
          showToastRef.current(
            `New order ${shortId ? `#${shortId} ` : ""}(${money(payload?.total as number ?? 0)}) received!`,
          );
          setRefreshKey((k) => k + 1);
          setOrdersRefreshKey((k) => k + 1);
        },
        "admin:order_updated": (payload) => {
          const targetId = String(payload?.orderId || "");
          if (!targetId) return;
          setDashboard((current) => ({
            ...current,
            orders: current.orders.map((order) =>
              getRecordId(order) === targetId
                ? {
                    ...order,
                    status: (payload.status as string) || order.status,
                    carrier: (payload.carrier as string | undefined) ?? order.carrier,
                    trackingNumber:
                      (payload.trackingNumber as string | undefined) ?? order.trackingNumber,
                    trackingUrl: (payload.trackingUrl as string | undefined) ?? order.trackingUrl,
                  }
                : order,
            ),
          }));
          setOrdersRefreshKey((k) => k + 1);
        },
        "inventory:low_stock": (payload) => {
          showToastRef.current(
            `Low stock alert: ${String(payload?.name || "Product")} (${String(payload?.stock ?? 0)} left)`,
          );
        },
      },
    });
  }, []);

  const openEditor = useCallback(
    (product: Product | null = null) => {
      if (!canWriteProducts) return;
      setEditingProduct(product);
      setEditorOpen(true);
    },
    [canWriteProducts],
  );

  const closeEditor = useCallback(() => {
    setEditorOpen(false);
    setEditingProduct(null);
  }, []);

  const refreshCatalogData = useCallback(async () => {
    setProductsRefreshKey((key) => key + 1);
    setRefreshKey((key) => key + 1);
    await reload();
  }, [reload]);

  async function handleSaveProduct(productInput: FormData | Product) {
    try {
      setSaving(true);
      setUploadProgress(null);
      const previousImages = editingProduct
        ? Array.isArray(editingProduct.images) && editingProduct.images.length > 0
          ? editingProduct.images
          : [editingProduct.image].filter((url): url is string => Boolean(url))
        : [];

      const payload = await buildProductPayload(productInput, (pct) =>
        setUploadProgress(pct),
      );
      await saveProduct(payload as Product);

      const keptSet = new Set(payload.images || []);
      const removedCloudUrls = previousImages.filter(
        (url) => isCloudinaryUrl(url) && !keptSet.has(url),
      );
      removedCloudUrls.forEach((url) => {
        deleteUploadedImage(url).catch(() => {});
      });

      showToast("Product saved successfully.");
      closeEditor();
      await refreshCatalogData();
    } catch (err) {
      showToast(getErrorMessage(err, "Could not save product."));
    } finally {
      setSaving(false);
      setUploadProgress(null);
    }
  }

  async function confirmDeleteProduct() {
    const targetId = getRecordId(pendingDeleteProduct);
    if (!targetId || deletingIdsRef.current.has(targetId)) return;

    deletingIdsRef.current.add(targetId);

    try {
      setDeleting(true);
      await deleteProduct(targetId);

      if (editingProduct && getRecordId(editingProduct) === targetId) {
        closeEditor();
      }
      if (variantProduct && getRecordId(variantProduct) === targetId) {
        setVariantProduct(null);
      }

      setPendingDeleteProduct(null);
      showToast("Product deleted successfully.");
      await refreshCatalogData();
    } catch (err) {
      showToast(getErrorMessage(err, "Could not delete product."));
    } finally {
      deletingIdsRef.current.delete(targetId);
      setDeleting(false);
    }
  }

  async function handleStatusChange(
    id: string,
    statusOrPayload: string | Record<string, unknown>,
  ) {
    if (!id || !canUpdateOrders) return null;

    const targetId = String(id);
    const fallbackStatus =
      typeof statusOrPayload === "string"
        ? statusOrPayload
        : String(statusOrPayload?.status || "");

    try {
      setUpdatingOrderId(targetId);
      const result = await updateOrderStatus(id, statusOrPayload);
      const updatedOrder = result?.order;

      setDashboard((current) => ({
        ...current,
        orders: current.orders.map((order) => {
          if (getRecordId(order) !== targetId) return order;
          return updatedOrder || { ...order, status: fallbackStatus };
        }),
      }));

      showToast("Order updated.");
      return updatedOrder || null;
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update order."));
      return null;
    } finally {
      setUpdatingOrderId((current) => (current === targetId ? null : current));
    }
  }

  function handleOrderUpdated(updatedOrder: Order) {
    const targetId = getRecordId(updatedOrder);
    setDashboard((current) => ({
      ...current,
      orders: current.orders.map((order) =>
        getRecordId(order) === targetId ? updatedOrder : order,
      ),
    }));
    setRefreshKey((key) => key + 1);
  }

  return {
    products,
    productError: getErrorMessage(productFetchError, ""),
    dashboard,
    adminLoading,
    dashboardError,
    productsRefreshKey,
    ordersRefreshKey,
    editorOpen,
    editingProduct,
    variantProduct,
    setVariantProduct,
    pendingDeleteProduct,
    setPendingDeleteProduct,
    saving,
    uploadProgress,
    deleting,
    updatingOrderId,
    openEditor,
    closeEditor,
    refreshCatalogData,
    handleSaveProduct,
    confirmDeleteProduct,
    handleStatusChange,
    handleOrderUpdated,
    showToast,
  };
}
