import express from "express";
import {
  getSummary,
  listAdminOrders,
  updateOrderStatus,
  createProduct,
  updateProduct,
  removeProduct,
} from "../controllers/adminController.js";
import { requireAuth, requireStaff } from "../middleware/auth.js";
import { hasPermission } from "../middleware/rbac.js";

const router = express.Router();

// Require authenticated staff/admin permissions for admin endpoints
router.use(requireAuth);

// Analytics & Dashboard Summary
router.get("/summary", requireStaff, getSummary);

// Order Management
router.get("/orders", hasPermission("orders:read"), listAdminOrders);
router.patch("/orders/:id/status", hasPermission("orders:status"), updateOrderStatus);
router.put("/orders/:id/status", hasPermission("orders:status"), updateOrderStatus);

// Product Management
router.post("/products", hasPermission("products:write"), createProduct);
router.put("/products/:id", hasPermission("products:write"), updateProduct);
router.delete("/products/:id", hasPermission("products:delete"), removeProduct);

export default router;
