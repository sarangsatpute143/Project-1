import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AnalyticsRevenueCard from "../Admin/admin/AnalyticsRevenueCard";
import CartPage from "../Page/CartPage";
import ConfirmModal from "../components/common/ConfirmModal";
import OrderHeaderCard from "../components/orders/OrderHeaderCard";
import OrderItemsSummaryCard from "../components/orders/OrderItemsSummaryCard";
import OrderShippingCard from "../components/orders/OrderShippingCard";
import OrderTimelineCard from "../components/orders/OrderTimelineCard";
import TrackOrderLookupCard from "../components/orders/TrackOrderLookupCard";
import ProductPurchasePanel from "../components/products/ProductPurchasePanel";
import SubscribeBox from "../components/products/SubscribeBox";
import { AuthProvider } from "../context/AuthContext";
import { CartProvider } from "../context/CartContext";
import { ToastProvider } from "../context/ToastContext";

describe("Storefront ConfirmModal", () => {
  it("renders alertdialog and invokes confirm and cancel callbacks", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <ConfirmModal
        isOpen
        title="Clear Shopping Cart"
        message="Remove all items?"
        confirmLabel="Clear Cart"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(screen.getByText("Clear Shopping Cart")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Clear Cart" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe("Separated OrderDetail components", () => {
  const sampleOrder = {
    _id: "65a1b2c3d4e5f6a7b8c9d001",
    name: "Asha Rao",
    email: "asha@example.com",
    phone: "+919876543210",
    address: "12 MG Road",
    city: "Nagpur",
    state: "MH",
    pincode: "440001",
    status: "Shipped",
    paymentMethod: "COD",
    paymentStatus: "Pending",
    carrier: "Delhivery",
    trackingNumber: "DLV123456",
    subtotal: 500,
    delivery: 49,
    total: 549,
    items: [{ productId: "p1", name: "Organic Oats", quantity: 2, price: 250 }],
    statusHistory: [
      { status: "Received", note: "Order placed", changedAt: "2026-12-20T10:00:00Z" },
      { status: "Shipped", note: "Dispatched", changedAt: "2026-12-21T10:00:00Z" },
    ],
  };

  it("renders header tracker, items, shipping address, and timeline cleanly", () => {
    const onDownloadInvoice = vi.fn();

    render(
      <MemoryRouter>
        <OrderHeaderCard
          order={sampleOrder}
          orderId={sampleOrder._id}
          busy={false}
          onCompletePayment={vi.fn()}
          onDownloadInvoice={onDownloadInvoice}
          onRequestCancel={vi.fn()}
        />
        <OrderItemsSummaryCard order={sampleOrder} />
        <OrderShippingCard order={sampleOrder} />
        <OrderTimelineCard history={sampleOrder.statusHistory} />
      </MemoryRouter>,
    );

    expect(screen.getByText(/Order #b8c9d001/i)).toBeTruthy();
    expect(screen.getByText("DLV123456")).toBeTruthy();
    expect(screen.getByText(/Organic Oats × 2/)).toBeTruthy();
    expect(screen.getByText("Asha Rao")).toBeTruthy();
    expect(screen.getByText("Dispatched")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Download Invoice PDF/i }),
    );
    expect(onDownloadInvoice).toHaveBeenCalledTimes(1);
  });
});

describe("ProductPurchasePanel", () => {
  it("supports selecting variants and adding to cart", () => {
    const onSelectVariant = vi.fn();
    const onAddToCart = vi.fn();

    const product = {
      _id: "p1",
      name: "Organic Oats",
      category: "Groceries",
      price: 200,
      stock: 5,
      variants: [
        { _id: "v1", sku: "OATS-500G", price: 200, stock: 5, attributes: { size: "500g" } },
        { _id: "v2", sku: "OATS-1KG", price: 350, stock: 3, attributes: { size: "1kg" } },
      ],
    };

    render(
      <MemoryRouter>
        <AuthProvider>
          <ToastProvider>
            <ProductPurchasePanel
              product={product}
              routeId="p1"
              reviewsCount={4}
              selectedVariant={product.variants[0]}
              onSelectVariant={onSelectVariant}
              activePrice={200}
              activeCompareAt={250}
              activeStock={5}
              hasDiscount
              discountPercent={20}
              quantity={1}
              onQuantityChange={vi.fn()}
              savedInWishlist={false}
              onAddToCart={onAddToCart}
              onToggleWishlist={vi.fn()}
            />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText("20% OFF")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /1kg/i }));
    expect(onSelectVariant).toHaveBeenCalledWith(product.variants[1]);

    fireEvent.click(screen.getByRole("button", { name: /Add to Cart/i }));
    expect(onAddToCart).toHaveBeenCalledTimes(1);
  });
});

describe("CartPage accessible Clear Cart confirmation", () => {
  it("opens ConfirmModal instead of native window.confirm when clearing cart", () => {
    localStorage.setItem(
      "mh_cart",
      JSON.stringify([
        { _id: "p1", name: "Organic Oats", price: 200, stock: 5, qty: 2 },
      ]),
    );
    const confirmSpy = vi.spyOn(window, "confirm");

    render(
      <MemoryRouter>
        <AuthProvider>
          <CartProvider>
            <ToastProvider>
              <CartPage />
            </ToastProvider>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Clear Cart/i }));
    expect(confirmSpy).not.toHaveBeenCalled();
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: "Clear Cart" }));
    expect(screen.getByText("Your cart is empty")).toBeTruthy();

    confirmSpy.mockRestore();
    localStorage.removeItem("mh_cart");
  });
});

describe("TrackOrderLookupCard and SubscribeBox", () => {
  it("normalizes order ID with leading # and invokes onTrack", () => {
    const onTrack = vi.fn();

    render(<TrackOrderLookupCard onTrack={onTrack} />);

    const input = screen.getByLabelText(/Order ID/i);
    fireEvent.change(input, { target: { value: "#MH12345678" } });
    fireEvent.click(screen.getByRole("button", { name: /Track Order/i }));

    expect(onTrack).toHaveBeenCalledWith("MH12345678");
  });

  it("lets authenticated users choose a saved delivery address in SubscribeBox", () => {
    localStorage.setItem("mh_token", "fake-jwt-token");
    localStorage.setItem(
      "mh_user",
      JSON.stringify({
        _id: "u1",
        name: "Asha",
        email: "asha@example.com",
        role: "customer",
        addresses: [
          {
            _id: "addr1",
            label: "Home",
            fullName: "Asha",
            phone: "9876543210",
            address: "12 MG Rd",
            city: "Nagpur",
            state: "MH",
            pincode: "440001",
            isDefault: true,
          },
          {
            _id: "addr2",
            label: "Office",
            fullName: "Asha",
            phone: "9876543210",
            address: "99 Tech Park",
            city: "Pune",
            state: "MH",
            pincode: "411001",
          },
        ],
      }),
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <ToastProvider>
            <SubscribeBox productId="p1" routeId="p1" quantity={1} />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    const addressSelect = screen.getByLabelText(
      /Subscription delivery address/i,
    ) as HTMLSelectElement;
    expect(addressSelect.value).toBe("addr1");
    fireEvent.change(addressSelect, { target: { value: "addr2" } });
    expect(addressSelect.value).toBe("addr2");

    localStorage.removeItem("mh_token");
    localStorage.removeItem("mh_user");
  });
});

describe("AnalyticsRevenueCard SVG trend chart", () => {
  it("renders interactive SVG revenue chart bars and KPIs", () => {
    render(
      <AnalyticsRevenueCard
        period="7d"
        onPeriodChange={vi.fn()}
        loading={false}
        error=""
        revenueData={{
          summary: {
            totalRevenue: 4500,
            totalOrders: 5,
            averageOrderValue: 900,
          },
          chartData: [
            { date: "2026-12-20", revenue: 1500, orders: 2 },
            { date: "2026-12-21", revenue: 3000, orders: 3 },
          ],
        }}
        onRefresh={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("img", { name: /Daily revenue column chart/i }),
    ).toBeTruthy();
    expect(screen.getByText(/₹4,500/)).toBeTruthy();
  });
});
