import express from "express";
import {
  getRevenueAnalytics,
  getTopProducts,
  getLowStockAlerts,
  exportOrdersCsv,
  getAbandonedCartsReport,
} from "../controllers/analyticsController.js";
import { requireAdmin } from "../middleware/auth.js";

const router = express.Router();

// All analytics endpoints require store owner / admin credentials
router.use(requireAdmin);

router.get("/revenue", getRevenueAnalytics);
router.get("/top-products", getTopProducts);
router.get("/low-stock", getLowStockAlerts);
router.get("/orders/export.csv", exportOrdersCsv);
router.get("/abandoned-carts", getAbandonedCartsReport);

export default router;
