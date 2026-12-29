import express from "express";
import { protect, adminOnly } from "../middleware/auth.js";
import { hasPermission } from "../middleware/rbac.js";
import {
  createSubscription,
  getMySubscriptions,
  pauseSubscription,
  resumeSubscription,
  cancelSubscription,
  listAllSubscriptionsAdmin,
  triggerBillingRun,
} from "../controllers/subscriptionController.js";

const router = express.Router();

// Customer Endpoints
router.post("/", protect, createSubscription);
router.get("/my-subscriptions", protect, getMySubscriptions);
router.patch("/:id/pause", protect, pauseSubscription);
router.patch("/:id/resume", protect, resumeSubscription);
router.delete("/:id", protect, cancelSubscription);

// Admin & Support Endpoints
router.get(
  "/admin/all",
  protect,
  hasPermission("subscriptions:read"),
  listAllSubscriptionsAdmin
);
router.post("/admin/process-due", protect, adminOnly, triggerBillingRun);

export default router;

