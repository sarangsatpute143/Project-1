import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AuthProvider } from "../context/AuthContext";
import { CartProvider, useCart } from "../context/CartContext";

function CartHarness() {
  const { items, count, subtotal, addItem, changeQuantity, clearCart } =
    useCart();

  return (
    <div>
      <span data-testid="count">{count}</span>
      <span data-testid="subtotal">{subtotal}</span>
      <span data-testid="rows">{items.length}</span>

      <button
        type="button"
        onClick={() =>
          addItem({
            _id: "p1",
            name: "Organic Oats",
            category: "Groceries",
            price: 200,
            stock: 2,
            variantId: "v1",
            variantSku: "OATS-500G",
          })
        }
      >
        Add 500g
      </button>

      <button
        type="button"
        onClick={() =>
          addItem({
            _id: "p1",
            name: "Organic Oats",
            category: "Groceries",
            price: 350,
            stock: 5,
            variantId: "v2",
            variantSku: "OATS-1KG",
          })
        }
      >
        Add 1kg
      </button>

      <button type="button" onClick={() => changeQuantity("p1::v1", 1)}>
        Inc 500g
      </button>
      <button type="button" onClick={clearCart}>
        Clear
      </button>
    </div>
  );
}

describe("CartContext interactive state", () => {
  it("keeps product variants distinct, clamps to stock, and clears cleanly", () => {
    render(
      <AuthProvider>
        <CartProvider>
          <CartHarness />
        </CartProvider>
      </AuthProvider>,
    );

    fireEvent.click(screen.getByText("Add 500g"));
    fireEvent.click(screen.getByText("Add 1kg"));
    expect(screen.getByTestId("rows").textContent).toBe("2");
    expect(screen.getByTestId("count").textContent).toBe("2");
    expect(screen.getByTestId("subtotal").textContent).toBe("550");

    // Stock for v1 is 2 — incrementing twice must clamp at 2
    fireEvent.click(screen.getByText("Inc 500g"));
    fireEvent.click(screen.getByText("Inc 500g"));
    expect(screen.getByTestId("count").textContent).toBe("3");
    expect(screen.getByTestId("subtotal").textContent).toBe("750");

    fireEvent.click(screen.getByText("Clear"));
    expect(screen.getByTestId("rows").textContent).toBe("0");
    expect(screen.getByTestId("subtotal").textContent).toBe("0");
  });
});
