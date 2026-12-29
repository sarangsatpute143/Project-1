import express from "express";
import {
  applyCoupon,
  listCoupons,
  createCoupon,
  deleteCoupon,
} from "../controllers/couponController.js";
import { requireAdmin } from "../middleware/auth.js";

const router = express.Router();

// Public coupon verification for cart checkout
router.post("/apply", applyCoupon);

// Store Admin coupon management
router.get("/", requireAdmin, listCoupons);
router.post("/", requireAdmin, createCoupon);
router.delete("/:id", requireAdmin, deleteCoupon);

export default router;

