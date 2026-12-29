import express from "express";
import {
  getWalletBalance,
  redeemWalletPoints,
} from "../controllers/walletController.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

router.use(requireAuth);

router.get("/", getWalletBalance);
router.post("/redeem", redeemWalletPoints);

export default router;

