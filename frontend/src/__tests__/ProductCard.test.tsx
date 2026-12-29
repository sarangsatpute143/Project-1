import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ProductCard from "../components/products/ProductCard";
import { AuthProvider } from "../context/AuthContext";
import { ToastProvider } from "../context/ToastContext";
import { WishlistProvider } from "../context/WishlistContext";

describe("ProductCard variant selection", () => {
  it("lets shoppers select a variant chip and passes it to onAdd", () => {
    const onAdd = vi.fn();
    const product = {
      _id: "prod_1",
      name: "Cotton Tee",
      category: "Fashion",
      price: 499,
      stock: 10,
      variants: [
        { _id: "v_m", sku: "TEE-M", price: 499, stock: 5, attributes: { size: "M" } },
        { _id: "v_l", sku: "TEE-L", price: 599, stock: 4, attributes: { size: "L" } },
      ],
    };

    render(
      <MemoryRouter>
        <AuthProvider>
          <WishlistProvider>
            <ToastProvider>
              <ProductCard product={product} onAdd={onAdd} />
            </ToastProvider>
          </WishlistProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    const largeChip = screen.getByRole("button", { name: "L" });
    fireEvent.click(largeChip);

    expect(screen.getByText("₹599")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Add to Cart: Cotton Tee/i }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd.mock.calls[0][0].variantSku).toBe("TEE-L");
    expect(onAdd.mock.calls[0][0].price).toBe(599);
  });
});
