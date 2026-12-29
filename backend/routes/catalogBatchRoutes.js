import express from "express";
import { protect } from "../middleware/auth.js";
import { hasPermission } from "../middleware/rbac.js";
import {
  importProductsCsv,
  exportProductsCsv,
  bulkUpdateProducts,
} from "../controllers/catalogBatchController.js";

const router = express.Router();

router.post("/import-csv", protect, hasPermission("catalog:batch"), importProductsCsv);
router.get("/export-csv", protect, hasPermission("catalog:batch"), exportProductsCsv);
router.patch("/bulk-update", protect, hasPermission("catalog:batch"), bulkUpdateProducts);

export default router;

