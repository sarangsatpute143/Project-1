import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { ensureJsxTestLoader } from "../test/jsxLoader.js";

ensureJsxTestLoader();

const { default: ProductImage } = await import(
  "../components/products/ProductImage.jsx"
);
const { default: ProductSkeletonGrid } = await import(
  "../components/products/ProductSkeletonGrid.jsx"
);
const { default: OrdersListTab } = await import(
  "../components/orders/OrdersListTab.tsx"
);
const { default: ReturnsListTab } = await import(
  "../components/orders/ReturnsListTab.jsx"
);
const { default: SubscriptionsListTab } = await import(
  "../components/orders/SubscriptionsListTab.jsx"
);
const { default: RegisterSuccessStep } = await import(
  "../components/auth/RegisterSuccessStep.jsx"
);
const { default: ConfirmModal } = await import(
  "../Admin/admin/ConfirmModal.jsx"
);
const { default: AnalyticsTopProductsCard } = await import(
  "../Admin/admin/AnalyticsTopProductsCard.jsx"
);
const { ToastProvider } = await import("../context/ToastContext.tsx");
const { default: Footer } = await import("../components/layout/Footer.jsx");
const { default: OrderSummary } = await import(
  "../components/cart/OrderSummary.tsx"
);
const { default: CheckoutPaymentSection } = await import(
  "../components/checkout/CheckoutPaymentSection.jsx"
);
const { default: CheckoutAddressSection } = await import(
  "../components/checkout/CheckoutAddressSection.tsx"
);
const { default: OrderDetailsModal } = await import(
  "../Admin/admin/OrderDetailsModal.jsx"
);

function renderInRouter(node) {
  return renderToStaticMarkup(createElement(MemoryRouter, null, node));
}

test("ProductSkeletonGrid renders the requested count of loading placeholders", () => {
  const html = renderToStaticMarkup(
    createElement(ProductSkeletonGrid, { count: 4 }),
  );
  const cards = html.match(/sf-skeleton-card/g) || [];
  assert.equal(cards.length, 4);
  assert.match(html, /aria-busy="true"/);
});

test("ProductImage renders img for valid src and icon fallback when empty", () => {
  const withImage = renderToStaticMarkup(
    createElement(ProductImage, {
      src: "https://example.com/apple.jpg",
      alt: "Fresh Apples",
    }),
  );
  assert.match(withImage, /<img[^>]+alt="Fresh Apples"/);

  const withoutImage = renderToStaticMarkup(
    createElement(ProductImage, { src: "", alt: "No photo" }),
  );
  assert.doesNotMatch(withoutImage, /<img/);
  assert.match(withoutImage, /sf-card-img-fallback/);
});

test("OrdersListTab renders tracking link, items, and cancellable state accurately", () => {
  const orders = [
    {
      _id: "65a1b2c3d4e5f6a7b8c9d001",
      status: "Received",
      paymentMethod: "COD",
      paymentStatus: "Pending",
      total: 1250,
      items: [{ productId: "p1", name: "Rolled Oats", quantity: 2, price: 625 }],
    },
    {
      _id: "65a1b2c3d4e5f6a7b8c9d002",
      status: "Delivered",
      paymentMethod: "PHONEPE",
      paymentStatus: "Paid",
      total: 499,
      items: [{ productId: "p2", name: "Green Tea", quantity: 1, price: 499 }],
    },
  ];

  const html = renderInRouter(createElement(OrdersListTab, { orders }));
  assert.match(html, /\/orders\/65a1b2c3d4e5f6a7b8c9d001/);
  assert.match(html, /Track &amp; Details/);
  assert.match(html, /Rolled Oats × 2/);
  const cancelButtons = html.match(/Cancel Order/g) || [];
  assert.equal(cancelButtons.length, 1);
});

test("ReturnsListTab and SubscriptionsListTab render empty states cleanly", () => {
  const emptyReturns = renderToStaticMarkup(
    createElement(ReturnsListTab, { returns: [] }),
  );
  assert.match(emptyReturns, /No return requests/);

  const activeSubHtml = renderToStaticMarkup(
    createElement(SubscriptionsListTab, {
      subscriptions: [
        {
          _id: "sub1",
          productName: "A2 Milk",
          frequency: "WEEKLY",
          quantity: 1,
          status: "ACTIVE",
        },
      ],
    }),
  );
  assert.match(activeSubHtml, /A2 Milk/);
  assert.match(activeSubHtml, /Pause/);
  assert.match(activeSubHtml, /Cancel/);
});

test("RegisterSuccessStep, ConfirmModal, and AnalyticsTopProductsCard render accessible UI", () => {
  const successHtml = renderToStaticMarkup(
    createElement(RegisterSuccessStep, { onContinue: () => {} }),
  );
  assert.match(successHtml, /Account Created!/);
  assert.match(successHtml, /Go to Home/);

  const modalHtml = renderToStaticMarkup(
    createElement(ConfirmModal, {
      isOpen: true,
      title: "Delete Item",
      message: "Are you sure?",
      onConfirm: () => {},
      onCancel: () => {},
    }),
  );
  assert.match(modalHtml, /role="alertdialog"/);
  assert.match(modalHtml, /aria-modal="true"/);

  const analyticsHtml = renderToStaticMarkup(
    createElement(AnalyticsTopProductsCard, { topProducts: [] }),
  );
  assert.match(analyticsHtml, /No product sales recorded yet\./);
});

test("Footer omits multi-currency selector and OrderSummary renders INR pricing", () => {
  const footerHtml = renderInRouter(
    createElement(ToastProvider, null, createElement(Footer)),
  );
  assert.doesNotMatch(footerHtml, /footer-currency-picker/);
  assert.doesNotMatch(footerHtml, /Select display currency/);
  assert.doesNotMatch(footerHtml, /\bUSD\b/);
  assert.match(footerHtml, /Download App/);
  assert.match(footerHtml, /Follow Us/);
  assert.match(footerHtml, /100% Secure Payments/);

  const summaryHtml = renderInRouter(
    createElement(OrderSummary, {
      items: [{ _id: "p1", name: "Organic Oats", price: 500, qty: 1 }],
    }),
  );
  assert.match(summaryHtml, /₹500/);
  assert.match(summaryHtml, /₹49/);
  assert.match(summaryHtml, /₹549/);
});

test("OrdersListTab highlights pending online orders with Complete Payment CTA", () => {
  const html = renderInRouter(
    createElement(OrdersListTab, {
      orders: [
        {
          _id: "65a1b2c3d4e5f6a7b8c9d099",
          status: "Pending Payment",
          paymentMethod: "PHONEPE",
          paymentStatus: "Pending",
          total: 750,
          items: [{ productId: "p1", name: "Rice", quantity: 1, price: 750 }],
        },
      ],
    }),
  );
  assert.match(html, /Complete Payment/);
  assert.doesNotMatch(html, /Track &amp; Details/);
});

test("OrderSummary, CheckoutPaymentSection, and CheckoutAddressSection handle wallet points and rates", () => {
  const summaryWithWallet = renderInRouter(
    createElement(OrderSummary, {
      items: [{ _id: "p1", name: "Organic Oats", price: 500, qty: 1 }],
      walletDiscount: 50,
      selectedRate: { provider: "Delhivery" },
    }),
  );
  assert.match(summaryWithWallet, /Loyalty Wallet/);
  assert.match(summaryWithWallet, /-₹50/);
  assert.match(summaryWithWallet, /Delhivery/);
  assert.match(summaryWithWallet, /₹499/);

  const paymentHtml = renderToStaticMarkup(
    createElement(CheckoutPaymentSection, {
      form: { paymentMethod: "COD", notes: "" },
      updateField: () => {},
      couponInput: "",
      setCouponInput: () => {},
      walletPoints: 120,
      usableWalletPoints: 120,
      useWalletPoints: true,
      onToggleWalletPoints: () => {},
    }),
  );
  assert.match(paymentHtml, /Redeem 120 Loyalty Points/);
  assert.match(paymentHtml, /Available wallet balance: 120 pts/);

  const addressHtml = renderToStaticMarkup(
    createElement(CheckoutAddressSection, {
      form: { address: "12 MG Rd", city: "Nagpur", state: "MH", pincode: "440001" },
      updateField: () => {},
      updateAddress: () => {},
      savedAddresses: [
        { _id: "a1", label: "Home", city: "Nagpur", pincode: "440001" },
      ],
      onSelectSavedAddress: () => {},
      checkShipping: () => {},
      shippingRates: [
        { id: "r1", provider: "Delhivery", service: "Surface", amount: 60, currency: "INR", estimatedDays: 3 },
      ],
      selectedRateId: "r1",
      onSelectRate: () => {},
    }),
  );
  assert.match(addressHtml, /checkout-rate-card is-selected/);
  assert.match(addressHtml, /type="radio"/);
  assert.match(addressHtml, /Home/);
});

test("OrderDetailsModal shows shipment tracking controls only when canUpdateStatus is true", () => {
  const order = {
    _id: "ord12345678",
    name: "Asha",
    email: "asha@example.com",
    phone: "9876543210",
    status: "Confirmed",
    paymentMethod: "COD",
    paymentStatus: "Pending",
    subtotal: 500,
    delivery: 49,
    total: 549,
    items: [{ productId: "p1", name: "Oats", quantity: 1, price: 500 }],
  };

  const withTracking = renderToStaticMarkup(
    createElement(OrderDetailsModal, {
      order,
      canUpdateStatus: true,
      onStatusChange: () => {},
      onClose: () => {},
      onOrderUpdated: () => {},
      showToast: () => {},
    }),
  );
  assert.match(withTracking, /Update Status &amp; Shipment Tracking/);
  assert.match(withTracking, /Save Status &amp; Tracking/);

  const readOnly = renderToStaticMarkup(
    createElement(OrderDetailsModal, {
      order,
      canUpdateStatus: false,
      onClose: () => {},
      onOrderUpdated: () => {},
      showToast: () => {},
    }),
  );
  assert.doesNotMatch(readOnly, /Update Status &amp; Shipment Tracking/);
});
