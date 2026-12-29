import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AdminReviewsPanel from "../Admin/admin/AdminReviewsPanel";
import AdminSubscriptionsPanel from "../Admin/admin/AdminSubscriptionsPanel";
import AdminSupportPanel from "../Admin/admin/AdminSupportPanel";
import ProductImageUploader from "../Admin/admin/ProductImageUploader";

describe("Admin parity panels and ProductImageUploader", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("AdminSupportPanel loads inquiries, resolves an open inquiry, and lists subscribers", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, options?: RequestInit) => {
        if (String(url).includes("/support/admin/messages") && options?.method === "PATCH") {
          return {
            ok: true,
            json: async () => ({ message: "Inquiry marked as resolved." }),
          };
        }
        if (String(url).includes("/support/admin/messages")) {
          return {
            ok: true,
            json: async () => ({
              messages: [
                {
                  _id: "m1",
                  name: "Kiran",
                  email: "kiran@example.com",
                  message: "Where is my order?",
                  status: "open",
                  createdAt: "2026-12-25T10:00:00Z",
                },
              ],
              total: 1,
            }),
          };
        }
        return {
          ok: true,
          json: async () => ({
            subscribers: [
              { _id: "s1", email: "news@example.com", createdAt: "2026-12-24T10:00:00Z" },
            ],
            total: 1,
          }),
        };
      }),
    );

    const showToast = vi.fn();
    render(<AdminSupportPanel showToast={showToast} />);

    await waitFor(() => {
      expect(screen.getByText("Kiran")).toBeTruthy();
    });
    expect(screen.getByText("news@example.com")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Resolve/i }));
    await waitFor(() => {
      expect(showToast).toHaveBeenCalledWith("Inquiry marked as resolved.");
    });
  });

  it("AdminReviewsPanel loads reviews and removes a review after confirmation", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, options?: RequestInit) => {
        if (options?.method === "DELETE") {
          return { ok: true, json: async () => ({ message: "Review deleted." }) };
        }
        return {
          ok: true,
          json: async () => ({
            reviews: [
              {
                _id: "rev_9",
                productId: "p1",
                productName: "Almond Butter",
                userName: "Rohan",
                rating: 4,
                comment: "Great texture!",
                createdAt: "2026-12-22T10:00:00Z",
              },
            ],
            total: 1,
          }),
        };
      }),
    );

    const showToast = vi.fn();
    render(<AdminReviewsPanel showToast={showToast} />);

    await waitFor(() => {
      expect(screen.getByText("Almond Butter")).toBeTruthy();
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Delete review by Rohan/i }),
    );
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Remove Review" }));

    await waitFor(() => {
      expect(showToast).toHaveBeenCalledWith(
        "Review deleted and rating recalculated.",
      );
    });
  });

  it("AdminSubscriptionsPanel renders customer subscriptions list and billing runner", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          subscriptions: [
            {
              _id: "sub_1",
              productName: "A2 Gir Cow Milk",
              frequency: "DAILY",
              quantity: 2,
              unitPrice: 90,
              status: "ACTIVE",
              nextBillingDate: "2026-12-30T10:00:00Z",
            },
          ],
          total: 1,
        }),
      }),
    );

    render(
      <AdminSubscriptionsPanel
        runningBilling={false}
        billingResult={null}
        onRunBilling={vi.fn()}
        canProcessBilling
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("A2 Gir Cow Milk")).toBeTruthy();
    });
    expect(screen.getByRole("button", { name: /Process Due Subscriptions/i })).toBeTruthy();
  });

  it("ProductImageUploader displays cover badge, reorder controls, and upload progress", () => {
    const onMoveImage = vi.fn();
    const { rerender } = render(
      <ProductImageUploader
        images={[
          { url: "https://example.com/1.jpg", file: null },
          { url: "https://example.com/2.jpg", file: null },
        ]}
        maxImages={5}
        imageError=""
        saving={false}
        onSelectFiles={vi.fn()}
        onRemoveImage={vi.fn()}
        onMoveImage={onMoveImage}
      />,
    );

    expect(screen.getByText("Cover")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Move image 1 right/i }));
    expect(onMoveImage).toHaveBeenCalledWith(0, 1);

    rerender(
      <ProductImageUploader
        images={[
          { url: "https://example.com/1.jpg", file: null },
          { url: "https://example.com/2.jpg", file: null },
        ]}
        maxImages={5}
        imageError=""
        saving
        uploadProgress={60}
        onSelectFiles={vi.fn()}
        onRemoveImage={vi.fn()}
        onMoveImage={onMoveImage}
      />,
    );

    expect(screen.getByText("Uploading images... 60%")).toBeTruthy();
  });
});
