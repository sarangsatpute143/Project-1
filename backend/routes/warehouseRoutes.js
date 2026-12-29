import express from "express";
import {
  getWarehouses,
  findFulfillmentRoute,
  createWarehouse,
} from "../controllers/warehouseController.js";
import { requireAdmin } from "../middleware/auth.js";

const router = express.Router();

router.get("/", getWarehouses);
router.post("/route", findFulfillmentRoute);
router.post("/", requireAdmin, createWarehouse);

export default router;

