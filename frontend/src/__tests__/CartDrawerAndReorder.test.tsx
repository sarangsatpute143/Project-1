import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ProductsPage from "../Page/ProductsPage";
import CartDrawer from "../components/cart/CartDrawer";
import CartLinkBadge from "../components/layout/CartLinkBadge";
import OrdersListTab from "../components/orders/OrdersListTab";
import ProductReviews from "../components/products/ProductReviews";
import { AuthProvider } from "../context/AuthContext";
import { CartProvider, useCart } from "../context/CartContext";
import { ToastProvider } from "../context/ToastContext";
import { reorderOrderItems } from "../utils/reorder";

function CartDrawerHarness() {
  const { addItem } = useCart();
  return (
    <>
      <button
        type="button"
        onClick={() =>
          addItem(
            {
              _id: "p1",
              name: "Organic Rolled Oats",
              category: "Groceries",
              price: 250,
              stock: 5,
            },
            1,
          )
        }
      >
        Seed Item
      </button>
      <CartLinkBadge />
      <CartDrawer />
    </>
  );
}

describe("CartDrawer, Reorder, and ProductReviews", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("opens CartDrawer from header badge, updates quantities, and closes cleanly", () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <CartProvider>
            <ToastProvider>
              <CartDrawerHarness />
            </ToastProvider>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText("Seed Item"));
    fireEvent.click(screen.getByRole("button", { name: /Open cart/i }));

    expect(
      screen.getByRole("dialog", { name: /Shopping cart drawer/i }),
    ).toBeTruthy();
    expect(screen.getByText("Organic Rolled Oats")).toBeTruthy();
    expect(screen.getByRole("link", { name: /View Full Cart/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Checkout/i })).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Increase quantity of Organic Rolled Oats/i }),
    );
    expect(screen.getByText(/Your Cart \(2 items\)/i)).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Close cart drawer/i }),
    );
    expect(
      screen.queryByRole("dialog", { name: /Shopping cart drawer/i }),
    ).toBeNull();
  });

  it("triggers Buy Again reorder and adds items to cart", () => {
    const onReorder = vi.fn();
    const order = {
      _id: "ord_12345678",
      status: "Delivered",
      paymentMethod: "COD",
      paymentStatus: "Paid",
      total: 500,
      items: [
        {
          productId: "p1",
          name: "Organic Rolled Oats",
          quantity: 2,
          price: 250,
        },
      ],
    };

    render(
      <MemoryRouter>
        <OrdersListTab orders={[order]} onReorder={onReorder} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Buy Again/i }));
    expect(onReorder).toHaveBeenCalledWith(order);

    const addItem = vi.fn();
    const showToast = vi.fn();
    const openDrawer = vi.fn();
    const count = reorderOrderItems(order, addItem, showToast, openDrawer);
    expect(count).toBe(1);
    expect(addItem).toHaveBeenCalledTimes(1);
    expect(openDrawer).toHaveBeenCalledTimes(1);
  });

  it("sorts, paginates, and lets authors delete reviews in ProductReviews", async () => {
    localStorage.setItem("mh_token", "jwt-token");
    localStorage.setItem(
      "mh_user",
      JSON.stringify({ _id: "u1", name: "Asha", email: "asha@example.com", role: "customer" }),
    );

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: "Review deleted." }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const onReviewDeleted = vi.fn();
    const reviews = Array.from({ length: 6 }, (_, i) => ({
      _id: `rev_${i + 1}`,
      userId: i === 0 ? "u1" : `u_${i + 2}`,
      userName: i === 0 ? "Asha" : `User ${i + 2}`,
      rating: i === 0 ? 2 : 5,
      comment: `Review number ${i + 1}`,
      createdAt: `2026-12-${String(10 + i).padStart(2, "0")}T10:00:00Z`,
    }));

    render(
      <MemoryRouter>
        <AuthProvider>
          <ToastProvider>
            <ProductReviews
              productId="p1"
              routeId="p1"
              reviews={reviews}
              onReviewDeleted={onReviewDeleted}
            />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Show More Reviews \(1 remaining\)/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Sort reviews"), {
      target: { value: "lowest" },
    });

    const deleteBtn = screen.getByRole("button", {
      name: /Delete review by Asha/i,
    });
    fireEvent.click(deleteBtn);

    await waitFor(() => {
      expect(onReviewDeleted).toHaveBeenCalledWith("rev_1");
    });
  });

  it("preserves full search input while rapidly typing in ProductsPage", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          products: [],
          pagination: { total: 0, page: 1, pages: 1, limit: 12 },
        }),
      }),
    );

    render(
      <MemoryRouter initialEntries={["/products"]}>
        <AuthProvider>
          <CartProvider>
            <ToastProvider>
              <ProductsPage />
            </ToastProvider>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    const searchInput = screen.getByLabelText(
      /Search Product/i,
    ) as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: "f" } });
    fireEvent.change(searchInput, { target: { value: "fr" } });
    fireEvent.change(searchInput, { target: { value: "fru" } });
    fireEvent.change(searchInput, { target: { value: "frui" } });
    fireEvent.change(searchInput, { target: { value: "fruit" } });

    expect(searchInput.value).toBe("fruit");
  });
});
