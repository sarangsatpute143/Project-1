import express from "express";
import {
  createOrder,
  listMyOrders,
  listAllOrders,
  getOrderByIdHandler,
  updateOrderStatus,
  cancelOrder,
  refundOrder,
  downloadInvoicePdf,
  initiatePhonePePayment,
  verifyPhonePePayment,
  initiateRazorpayPayment,
  verifyRazorpayPayment,
} from "../controllers/orderController.js";
import { requireAuth, requireAdmin, optionalAuth } from "../middleware/auth.js";
import { hasPermission } from "../middleware/rbac.js";

const router = express.Router();

// Order creation & lookup
router.post("/", optionalAuth, createOrder);
router.get("/my", requireAuth, listMyOrders);
router.get("/", requireAuth, hasPermission("orders:read"), listAllOrders);
router.get("/:id", optionalAuth, getOrderByIdHandler);

// Phase 14: Downloadable PDF Tax Invoice
router.get("/:id/invoice.pdf", optionalAuth, downloadInvoicePdf);

// Order lifecycle: status update, cancellation & refund
router.patch("/:id/status", requireAuth, hasPermission("orders:status"), updateOrderStatus);
router.post("/:id/cancel", optionalAuth, cancelOrder);
router.post("/:id/refund", requireAdmin, refundOrder);

// Payment routes
router.post("/:id/pay/phonepe", initiatePhonePePayment);
router.post("/:id/pay/phonepe/verify", verifyPhonePePayment);
router.post("/:id/pay/razorpay", initiateRazorpayPayment);
router.post("/:id/pay/razorpay/verify", verifyRazorpayPayment);

export default router;
