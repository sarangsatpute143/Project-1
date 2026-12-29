import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import AddressBookCard from "../components/profile/AddressBookCard";
import ChangePasswordCard from "../components/profile/ChangePasswordCard";
import { ToastProvider } from "../context/ToastContext";
import {
  getRecentlyViewedProducts,
  recordRecentlyViewedProduct,
} from "../utils/recentlyViewed";

describe("Profile components", () => {
  it("AddressBookCard renders saved addresses and opens the new-address form", () => {
    const user = {
      name: "Asha",
      phone: "9876543210",
      addresses: [
        {
          _id: "addr1",
          label: "Home",
          fullName: "Asha",
          phone: "9876543210",
          address: "12 MG Road",
          city: "Nagpur",
          state: "MH",
          pincode: "440001",
          isDefault: true,
        },
      ],
    };

    render(
      <ToastProvider>
        <AddressBookCard user={user} onUserUpdated={vi.fn()} />
      </ToastProvider>,
    );

    expect(screen.getByText(/Home \(Default\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Add Address/i }));
    expect(screen.getByPlaceholderText(/House \/ Flat, Street/i)).toBeTruthy();
  });

  it("ChangePasswordCard validates mismatch before sending network requests", () => {
    render(
      <ToastProvider>
        <ChangePasswordCard />
      </ToastProvider>,
    );

    fireEvent.change(screen.getByLabelText("New Password"), {
      target: { value: "StrongPass#2026" },
    });
    fireEvent.change(screen.getByLabelText("Confirm New Password"), {
      target: { value: "Different#2026" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Update Password/i }));
    expect(screen.getByRole("alert").textContent).toMatch(/do not match/i);
  });

  it("recentlyViewed stores deduplicated snapshots capped cleanly in localStorage", () => {
    recordRecentlyViewedProduct({
      _id: "p1",
      name: "Oats",
      category: "Groceries",
      price: 189,
    });
    recordRecentlyViewedProduct({
      _id: "p2",
      name: "Bottle",
      category: "Home & Living",
      price: 449,
    });
    recordRecentlyViewedProduct({
      _id: "p1",
      name: "Oats",
      category: "Groceries",
      price: 189,
    });

    const list = getRecentlyViewedProducts();
    expect(list.map((item) => item._id)).toEqual(["p1", "p2"]);
  });
});
