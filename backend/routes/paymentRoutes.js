import express from "express";
import {
  createPhonePeOrder,
  phonePeStatus,
  createRazorpayOrderForCheckout,
  verifyRazorpayPayment,
  handleRazorpayWebhook,
  handlePhonePeWebhook,
} from "../controllers/paymentController.js";

const router = express.Router();

// PhonePe endpoints
router.post("/phonepe/create", createPhonePeOrder);
router.get("/phonepe/status/:orderId", phonePeStatus);
router.post("/phonepe/webhook", handlePhonePeWebhook);

// Razorpay endpoints
router.post("/razorpay/create", createRazorpayOrderForCheckout);
router.post("/razorpay/verify", verifyRazorpayPayment);
router.post("/razorpay/webhook", handleRazorpayWebhook);

export default router;
