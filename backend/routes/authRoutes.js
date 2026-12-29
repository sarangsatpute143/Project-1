import express from "express";
import {
  register,
  login,
  googleLogin,
  currentUser,
  updateProfile,
  forgotPassword,
  resetPassword,
  addSavedAddress,
  updateSavedAddress,
  deleteSavedAddress,
  changePassword,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

// Sensitive authentication endpoints protected by brute-force rate limiter
router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/google", authLimiter, googleLogin);
router.post("/forgot-password", authLimiter, forgotPassword);
router.post("/reset-password", authLimiter, resetPassword);

// Profile, password & saved address book management
router.get("/me", requireAuth, currentUser);
router.put("/profile", requireAuth, updateProfile);
router.put("/change-password", requireAuth, changePassword);
router.post("/addresses", requireAuth, addSavedAddress);
router.put("/addresses/:addressId", requireAuth, updateSavedAddress);
router.delete("/addresses/:addressId", requireAuth, deleteSavedAddress);

export default router;
