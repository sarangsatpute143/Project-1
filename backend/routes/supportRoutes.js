import express from "express";
import {
  submitContactMessage,
  subscribeNewsletter,
  listSupportMessages,
  updateSupportMessageStatus,
  listNewsletterSubscribers,
} from "../controllers/supportController.js";
import { requireAuth } from "../middleware/auth.js";
import { hasPermission } from "../middleware/rbac.js";

const router = express.Router();

router.post("/contact", submitContactMessage);
router.post("/newsletter", subscribeNewsletter);

// Staff / Support inbox & newsletter management
router.get(
  "/admin/messages",
  requireAuth,
  hasPermission("users:read"),
  listSupportMessages
);
router.patch(
  "/admin/messages/:id",
  requireAuth,
  hasPermission("users:read"),
  updateSupportMessageStatus
);
router.get(
  "/admin/subscribers",
  requireAuth,
  hasPermission("users:read"),
  listNewsletterSubscribers
);

export default router;
