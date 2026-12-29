import { lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";

import "./AdminPage.css";
import "./AdminTables.css";
import "./AdminModals.css";
import "./AdminResponsive.css";
import PageLoader from "../../components/common/PageLoader";
import { useAuth } from "../../context/AuthContext";
import { categories } from "../../data/catalog";
import usePageTitle from "../../hooks/usePageTitle";

import AdminHeader from "./AdminHeader";
import AdminSidebar from "./AdminSidebar";
import AdminStats from "./AdminStats";
import ConfirmModal from "./ConfirmModal";
import {
  getAllowedAdminTabs,
  hasAdminPermission,
  isFullAdmin,
} from "./adminPermissions";
import useAdminDashboard from "./useAdminDashboard";

// Lazy-load admin tabs & modals so staff only fetch chunks they can access
const AdminOverview = lazy(() => import("./AdminOverview"));
const ProductsSection = lazy(() => import("./ProductsSection"));
const OrdersSection = lazy(() => import("./OrdersSection"));
const AdminAnalytics = lazy(() => import("./AdminAnalytics"));
const AdminOperations = lazy(() => import("./AdminOperations"));
const AdminStaffAudit = lazy(() => import("./AdminStaffAudit"));
const ProductEditor = lazy(() => import("./ProductEditor"));
const ProductVariantsModal = lazy(() => import("./ProductVariantsModal"));

/**
 * Admin Dashboard Page composing RBAC tabs and delegating state to `useAdminDashboard`.
 */
export default function AdminPage() {
  usePageTitle("Admin Dashboard");
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const allowedTabs = getAllowedAdminTabs(user);
  const requestedTab = searchParams.get("tab");
  const tab =
    requestedTab && allowedTabs.includes(requestedTab)
      ? requestedTab
      : allowedTabs[0] || "overview";

  const canWriteProducts = hasAdminPermission(user, "products:write");
  const canDeleteProducts = hasAdminPermission(user, "products:delete");
  const canBatchProducts = hasAdminPermission(user, "catalog:batch");
  const canUpdateOrders = hasAdminPermission(user, "orders:status");
  const fullAdminAccess = isFullAdmin(user);

  const admin = useAdminDashboard(canWriteProducts, canUpdateOrders);

  function setTab(nextTab: string) {
    if (!allowedTabs.includes(nextTab)) return;
    setSearchParams({ tab: nextTab });
  }

  const productCategories = categories.filter(
    (category) => !String(category).toLowerCase().startsWith("all"),
  );

  return (
    <div className="admin-page">
      <AdminSidebar
        activeTab={tab}
        setTab={setTab}
        allowedTabs={allowedTabs}
        productsCount={
          admin.dashboard.stats.products || admin.products.length
        }
        ordersCount={admin.dashboard.stats.orders}
      />

      <main className="admin-content">
        <AdminHeader
          canAddProduct={canWriteProducts}
          onAddProduct={() => admin.openEditor()}
        />

        {admin.productError && (
          <p role="alert" className="table-message">
            {admin.productError}
          </p>
        )}

        {admin.dashboardError && tab === "overview" && (
          <p role="alert" className="table-message">
            {admin.dashboardError}
          </p>
        )}

        <Suspense fallback={<PageLoader />}>
          {tab === "overview" && (
            <>
              <AdminStats
                stats={admin.dashboard.stats}
                productsCount={
                  admin.dashboard.stats.products || admin.products.length
                }
                loading={admin.adminLoading}
              />

              <AdminOverview
                products={admin.products}
                onViewAll={() =>
                  setTab(
                    allowedTabs.includes("products")
                      ? "products"
                      : allowedTabs[0],
                  )
                }
                onEditProduct={canWriteProducts ? admin.openEditor : () => {}}
              />
            </>
          )}

          {tab === "products" && (
            <ProductsSection
              categories={productCategories}
              refreshKey={admin.productsRefreshKey}
              canWrite={canWriteProducts}
              canDelete={canDeleteProducts}
              canBatch={canBatchProducts}
              onAddProduct={() => admin.openEditor()}
              onEditProduct={admin.openEditor}
              onDeleteProduct={admin.setPendingDeleteProduct}
              onManageVariants={(product) => admin.setVariantProduct(product)}
              onReload={admin.refreshCatalogData}
              showToast={admin.showToast}
            />
          )}

          {tab === "orders" && (
            <OrdersSection
              fallbackOrders={admin.dashboard.orders}
              refreshKey={admin.ordersRefreshKey}
              canUpdateStatus={canUpdateOrders}
              canExport={fullAdminAccess}
              canRefund={fullAdminAccess}
              onStatusChange={admin.handleStatusChange}
              updatingOrderId={admin.updatingOrderId}
              onOrderUpdated={admin.handleOrderUpdated}
              showToast={admin.showToast}
            />
          )}

          {tab === "analytics" && (
            <AdminAnalytics
              products={admin.products}
              onEditProduct={admin.openEditor}
              showToast={admin.showToast}
            />
          )}

          {tab === "operations" && (
            <AdminOperations user={user} showToast={admin.showToast} />
          )}

          {tab === "staff" && <AdminStaffAudit showToast={admin.showToast} />}
        </Suspense>

        <footer className="admin-footer">MarketHub Admin Panel</footer>
      </main>

      <Suspense fallback={null}>
        {admin.editorOpen && (
          <ProductEditor
            isOpen={admin.editorOpen}
            product={admin.editingProduct}
            categories={productCategories}
            onClose={admin.closeEditor}
            onSave={admin.handleSaveProduct}
            saving={admin.saving}
            uploadProgress={admin.uploadProgress}
          />
        )}

        {admin.variantProduct && (
          <ProductVariantsModal
            product={admin.variantProduct}
            onClose={() => admin.setVariantProduct(null)}
            onUpdated={async (updatedProduct: unknown) => {
              if (updatedProduct) {
                admin.setVariantProduct(updatedProduct as never);
              }
              await admin.refreshCatalogData();
            }}
            showToast={admin.showToast}
          />
        )}
      </Suspense>

      <ConfirmModal
        isOpen={Boolean(admin.pendingDeleteProduct)}
        title="Delete Product"
        message={`Are you sure you want to delete "${admin.pendingDeleteProduct?.name || "this product"}"?`}
        confirmLabel="Delete Product"
        busy={admin.deleting}
        onConfirm={admin.confirmDeleteProduct}
        onCancel={() => admin.setPendingDeleteProduct(null)}
      />
    </div>
  );
}
