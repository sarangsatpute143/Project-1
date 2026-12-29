import express from "express";
import { protect } from "../middleware/auth.js";
import { hasPermission } from "../middleware/rbac.js";
import {
  requestReturn,
  getMyReturns,
  getReturnById,
  getAllReturns,
  updateReturnStatus,
  inspectAndResolveReturn,
} from "../controllers/returnController.js";

const router = express.Router();

// Customer Return Endpoints
router.post("/request", protect, requestReturn);
router.get("/my-returns", protect, getMyReturns);
router.get("/:id", protect, getReturnById);

// Admin Reverse Logistics Management Endpoints
router.get("/admin/all", protect, hasPermission("returns:read"), getAllReturns);
router.put("/admin/:id/status", protect, hasPermission("returns:write"), updateReturnStatus);
router.post("/admin/:id/inspect", protect, hasPermission("returns:write"), inspectAndResolveReturn);

export default router;

