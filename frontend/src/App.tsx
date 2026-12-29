import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { ToastProvider } from "./context/ToastContext";
import { WishlistProvider } from "./context/WishlistContext";

import CartDrawer from "./components/cart/CartDrawer";
import ErrorBoundary from "./components/common/ErrorBoundary";
import OfflineBanner from "./components/common/OfflineBanner";
import PageLoader from "./components/common/PageLoader";
import ScrollToTop from "./components/common/ScrollToTop";
import Toast from "./components/common/Toast";
import UpdatePrompt from "./components/common/UpdatePrompt";
import Footer from "./components/layout/Footer";
import Header from "./components/layout/Header";

// Eager Storefront Entry Pages (instant initial load)
import HomePage from "./Page/HomePage";
import LocationPage from "./Page/Location";
import ProductsPage from "./Page/ProductsPage";

// Lazy-Loaded Storefront & Checkout Pages (smaller initial bundle)
const ProductDetailPage = lazy(() => import("./Page/ProductDetailPage"));
const CartPage = lazy(() => import("./Page/CartPage"));
const CheckoutPage = lazy(() => import("./Page/CheckoutPage"));
const OrderSuccessPage = lazy(() => import("./Page/OrderSuccessPage"));

// Lazy-Loaded Account & Authentication Pages
const ProfilePage = lazy(() => import("./Page/ProfilePage"));
const OrdersPage = lazy(() => import("./Page/OrdersPage"));
const OrderDetailPage = lazy(() => import("./Page/OrderDetailPage"));
const TrackOrderPage = lazy(() => import("./Page/TrackOrderPage"));
const WishlistPage = lazy(() => import("./Page/WishlistPage"));
const LoginPage = lazy(() => import("./Page/LoginPage"));
const RegisterPage = lazy(() => import("./Page/RegisterPage"));
const ForgotPassword = lazy(() => import("./Page/ForgotPassword"));
const ResetPasswordPage = lazy(() => import("./Page/ResetPasswordPage"));

// Lazy-Loaded Support & Policy Pages
const ContactPage = lazy(() => import("./Page/ContactPage"));
const ShippingPage = lazy(() => import("./Page/ShippingPage"));
const FaqPage = lazy(() => import("./Page/FaqPage"));
const PolicyPage = lazy(() => import("./Page/PolicyPage"));

// Lazy-Loaded Admin Dashboard
const AdminPage = lazy(() => import("./Admin/admin/AdminPage"));
const RequireAdmin = lazy(() => import("./Admin/admin/RequireAdmin"));
const NotFoundPage = lazy(() => import("./Page/NotFoundPage"));

function AppRoute() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <div className="app-shell">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <OfflineBanner />
        <UpdatePrompt />
        <Header />

        <div id="main-content" className="app-content" tabIndex={-1}>
          <ErrorBoundary>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Storefront */}
                <Route path="/" element={<HomePage />} />
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/shop" element={<ProductsPage />} />
                <Route path="/products/:id" element={<ProductDetailPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/order-success" element={<OrderSuccessPage />} />
                <Route path="/location" element={<LocationPage />} />

                {/* Account & Auth */}
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/orders/:id" element={<OrderDetailPage />} />
                <Route path="/track-order" element={<TrackOrderPage />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />

                {/* Support & Policies */}
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/shipping" element={<ShippingPage />} />
                <Route path="/faq" element={<FaqPage />} />
                <Route
                  path="/privacy-policy"
                  element={<PolicyPage policyKey="privacy" />}
                />
                <Route
                  path="/terms"
                  element={<PolicyPage policyKey="terms" />}
                />
                <Route
                  path="/return-policy"
                  element={<PolicyPage policyKey="returns" />}
                />
                <Route
                  path="/cancellation-policy"
                  element={<PolicyPage policyKey="cancellation" />}
                />

                {/* Admin Panel */}
                <Route
                  path="/admin"
                  element={
                    <RequireAdmin>
                      <AdminPage />
                    </RequireAdmin>
                  }
                />

                {/* Fallback */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </div>

        <Footer />
        <CartDrawer />
        <Toast />
      </div>
    </BrowserRouter>
  );
}

/**
 * Root application shell wrapping global auth, wishlist, cart, and toast providers.
 */
export default function App() {
  return (
    <AuthProvider>
      <WishlistProvider>
        <CartProvider>
          <ToastProvider>
            <AppRoute />
          </ToastProvider>
        </CartProvider>
      </WishlistProvider>
    </AuthProvider>
  );
}
