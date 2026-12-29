import Coupon from "../models/Coupon.js";
import mongoose from "mongoose";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Validates and calculates discount for cart preview
 */
export async function applyCoupon(req, res, next) {
  try {
    const { code, subtotal } = req.body || {};
    const couponCode = String(code || "").trim().toUpperCase();
    const orderSubtotal = Number(subtotal || 0);

    if (!couponCode) {
      return res.status(400).json({ message: "Coupon code is required." });
    }

    if (!isDatabaseConnected()) {
      // Memory mock coupons
      if (couponCode === "WELCOME10") {
        const discount = Math.round((orderSubtotal * 10) / 100);
        return res.json({
          valid: true,
          discount,
          coupon: { code: "WELCOME10", discountType: "percentage", value: 10 },
          message: "Coupon applied successfully!",
        });
      }
      return res.status(404).json({ message: "Coupon code not found." });
    }

    const coupon = await Coupon.findOne({ code: couponCode, active: true });
    if (!coupon) {
      return res.status(404).json({ message: "Invalid or inactive coupon code." });
    }

    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      return res.status(400).json({ message: "This coupon code has expired." });
    }

    if (coupon.usageLimit > 0 && coupon.usageCount >= coupon.usageLimit) {
      return res.status(400).json({ message: "This coupon has reached its usage limit." });
    }

    if (orderSubtotal < coupon.minOrderAmount) {
      return res.status(400).json({
        message: `A minimum subtotal of Rs ${coupon.minOrderAmount} is required for this coupon.`,
      });
    }

    let discount = 0;
    if (coupon.discountType === "percentage") {
      discount = Math.round((orderSubtotal * coupon.value) / 100);
      if (coupon.maxDiscount > 0) {
        discount = Math.min(discount, coupon.maxDiscount);
      }
    } else {
      discount = Math.min(coupon.value, orderSubtotal);
    }

    return res.json({
      valid: true,
      discount,
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        value: coupon.value,
      },
      message: "Coupon applied successfully!",
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Admin: List all coupons
 */
export async function listCoupons(_req, res, next) {
  try {
    if (!isDatabaseConnected()) {
      return res.json({ coupons: [] });
    }

    const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
    return res.json({ coupons });
  } catch (error) {
    next(error);
  }
}

/**
 * Admin: Create a new coupon
 */
export async function createCoupon(req, res, next) {
  try {
    const {
      code,
      description,
      discountType = "percentage",
      value,
      minOrderAmount = 0,
      maxDiscount = 0,
      expiresAt = null,
      usageLimit = 0,
    } = req.body || {};

    const cleanCode = String(code || "").trim().toUpperCase();
    const numValue = Number(value);

    if (!cleanCode || !Number.isFinite(numValue) || numValue <= 0) {
      return res.status(400).json({
        message: "Coupon code and positive discount value are required.",
      });
    }

    if (!isDatabaseConnected()) {
      return res.status(503).json({ message: "Database connection required." });
    }

    const existing = await Coupon.findOne({ code: cleanCode });
    if (existing) {
      return res.status(409).json({ message: "A coupon with this code already exists." });
    }

    const coupon = await Coupon.create({
      code: cleanCode,
      description: String(description || "").trim(),
      discountType,
      value: numValue,
      minOrderAmount: Number(minOrderAmount) || 0,
      maxDiscount: Number(maxDiscount) || 0,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      usageLimit: Number(usageLimit) || 0,
      active: true,
    });

    return res.status(201).json({
      message: "Coupon created successfully.",
      coupon,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Admin: Remove/deactivate coupon
 */
export async function deleteCoupon(req, res, next) {
  try {
    const { id } = req.params;

    if (!isDatabaseConnected() || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid coupon identifier." });
    }

    const coupon = await Coupon.findByIdAndUpdate(
      id,
      { $set: { active: false } },
      { new: true }
    );

    if (!coupon) {
      return res.status(404).json({ message: "Coupon not found." });
    }

    return res.json({ message: "Coupon deactivated successfully." });
  } catch (error) {
    next(error);
  }
}

