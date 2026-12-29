import express from "express";
import {
  mapsConfig,
  integrationStatus,
  sendOtp,
  verifyOtp,
  shippingRates,
} from "../controllers/integrationController.js";
import { otpLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

// Configuration & status
router.get("/maps-config", mapsConfig);
router.get("/status", integrationStatus);

// SMS OTP (Twilio) protected against abuse
router.post("/otp/send", otpLimiter, sendOtp);
router.post("/otp/verify", otpLimiter, verifyOtp);

// Shipping quotes (Shippo)
router.post("/shipping/rates", shippingRates);

export default router;
