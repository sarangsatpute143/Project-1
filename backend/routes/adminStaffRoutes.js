import express from "express";
import { protect, adminOnly } from "../middleware/auth.js";
import {
  listStaff,
  updateStaffRole,
  getAuditLogs,
} from "../controllers/adminStaffController.js";

const router = express.Router();

router.get("/staff", protect, adminOnly, listStaff);
router.put("/staff/:id/role", protect, adminOnly, updateStaffRole);
router.get("/audit-logs", protect, adminOnly, getAuditLogs);

export default router;

