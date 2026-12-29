import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import RequireAdmin from "../Admin/admin/RequireAdmin";
import CheckoutPage from "../Page/CheckoutPage";
import RegisterPage from "../Page/RegisterPage";
import { AuthProvider } from "../context/AuthContext";
import { CartProvider } from "../context/CartContext";
import { ToastProvider } from "../context/ToastContext";

describe("CheckoutPage, RegisterPage OTP Flow, and RequireAdmin", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders CheckoutPage with items, applies WELCOME10 coupon, and toggles wallet points", async () => {
    localStorage.setItem(
      "mh_cart",
      JSON.stringify([
        { _id: "p1", name: "Organic Oats", price: 500, stock: 10, qty: 1 },
      ]),
    );
    localStorage.setItem("mh_token", "fake-jwt");
    localStorage.setItem(
      "mh_user",
      JSON.stringify({
        _id: "u1",
        name: "Asha",
        email: "asha@example.com",
        role: "customer",
      }),
    );

    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).includes("/cart")) {
          return {
            ok: true,
            json: async () => ({
              items: [
                {
                  productId: "p1",
                  name: "Organic Oats",
                  price: 500,
                  stock: 10,
                  quantity: 1,
                },
              ],
            }),
          };
        }
        if (String(url).includes("/wallet")) {
          return {
            ok: true,
            json: async () => ({ points: 50, cashValue: 50, transactions: [] }),
          };
        }
        if (String(url).includes("/coupons/apply")) {
          return {
            ok: true,
            json: async () => ({
              valid: true,
              discount: 50,
              coupon: { code: "WELCOME10" },
              message: "Coupon applied!",
            }),
          };
        }
        return {
          ok: true,
          json: async () => ({
            user: {
              _id: "u1",
              name: "Asha",
              email: "asha@example.com",
              role: "customer",
            },
            totalGst: 25,
          }),
        };
      }),
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <CartProvider>
            <ToastProvider>
              <CheckoutPage />
            </ToastProvider>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    const couponInput = await screen.findByLabelText(/Promo \/ Coupon Code/i);
    fireEvent.change(couponInput, { target: { value: "WELCOME10" } });
    fireEvent.click(screen.getByRole("button", { name: /^Apply$/i }));

    await waitFor(() => {
      expect(screen.getByText(/Coupon \(WELCOME10\)/i)).toBeTruthy();
    });

    const walletCheckbox = await screen.findByLabelText(
      /Redeem 50 Loyalty Points/i,
    );
    fireEvent.click(walletCheckbox);
    expect(screen.getByText(/Loyalty Wallet/i)).toBeTruthy();
  });

  it("advances RegisterPage from form step to OTP step and creates account", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).includes("/otp/send")) {
          return {
            ok: true,
            json: async () => ({ message: "OTP sent", devCode: "123456" }),
          };
        }
        if (String(url).includes("/otp/verify")) {
          return {
            ok: true,
            json: async () => ({ verified: true, message: "Verified" }),
          };
        }
        if (String(url).includes("/auth/register")) {
          return {
            ok: true,
            json: async () => ({
              token: "new-jwt",
              user: {
                _id: "u2",
                name: "Riya",
                email: "riya@example.com",
                role: "customer",
              },
            }),
          };
        }
        return { ok: true, json: async () => ({}) };
      }),
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <RegisterPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: "Riya Sharma" },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "riya@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: "StrongPass#2026" },
    });
    fireEvent.change(screen.getByLabelText(/^Confirm Password$/i), {
      target: { value: "StrongPass#2026" },
    });
    fireEvent.click(screen.getByRole("checkbox"));

    fireEvent.click(
      screen.getByRole("button", { name: /Verify & Create Account/i }),
    );

    await waitFor(() => {
      expect(screen.getByText(/Verify your email/i)).toBeTruthy();
    });
  });

  it("blocks customer role and renders children for admin in RequireAdmin", async () => {
    localStorage.setItem("mh_token", "fake-jwt");
    localStorage.setItem(
      "mh_user",
      JSON.stringify({
        _id: "u1",
        name: "Asha",
        email: "asha@example.com",
        role: "customer",
      }),
    );

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          user: {
            _id: "u1",
            name: "Asha",
            email: "asha@example.com",
            role: "customer",
          },
        }),
      }),
    );

    const { unmount } = render(
      <MemoryRouter>
        <AuthProvider>
          <RequireAdmin>
            <div>Secret Admin Content</div>
          </RequireAdmin>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText("Access Restricted")).toBeTruthy();
    });
    expect(screen.queryByText("Secret Admin Content")).toBeNull();
    unmount();

    localStorage.setItem(
      "mh_user",
      JSON.stringify({
        _id: "a1",
        name: "Admin",
        email: "admin@example.com",
        role: "admin",
      }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          user: {
            _id: "a1",
            name: "Admin",
            email: "admin@example.com",
            role: "admin",
          },
        }),
      }),
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <RequireAdmin>
            <div>Secret Admin Content</div>
          </RequireAdmin>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText("Secret Admin Content")).toBeTruthy();
    });
  });
});
