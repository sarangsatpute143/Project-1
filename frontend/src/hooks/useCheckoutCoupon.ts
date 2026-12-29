import { useCallback, useState } from "react";
import { applyCoupon } from "../services/api";
import type { CartItem } from "../types";

/**
 * Manages promo coupon application and discount calculation on CheckoutPage.
 */
export default function useCheckoutCoupon(subtotal: number, items: CartItem[]) {
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
  } | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponMessage, setCouponMessage] = useState("");

  const couponDiscount = appliedCoupon
    ? Math.min(appliedCoupon.discount, subtotal)
    : 0;

  const handleApplyCoupon = useCallback(async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    try {
      setCouponBusy(true);
      setCouponMessage("");
      const result = await applyCoupon(code, subtotal, items);
      setAppliedCoupon({
        code: result?.coupon?.code || code,
        discount: Number(result?.discount || 0),
      });
      setCouponMessage(result?.message || "Coupon applied!");
    } catch (err) {
      setAppliedCoupon(null);
      setCouponMessage(
        err instanceof Error ? err.message : "Invalid coupon code.",
      );
    } finally {
      setCouponBusy(false);
    }
  }, [couponInput, subtotal, items]);

  const handleRemoveCoupon = useCallback(() => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponMessage("");
  }, []);

  return {
    couponInput,
    setCouponInput,
    appliedCoupon,
    couponDiscount,
    couponBusy,
    couponMessage,
    handleApplyCoupon,
    handleRemoveCoupon,
  };
}
