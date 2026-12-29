import express from "express";
import { checkPincode, calculateTax } from "../controllers/shippingController.js";

const router = express.Router();

// Pincode serviceability & delivery time check
router.get("/check-pincode/:pincode", checkPincode);

// GST Tax breakdown calculation
router.post("/calculate-tax", calculateTax);

export default router;

