import mongoose from "mongoose";
import { ROLE_PERMISSIONS } from "../middleware/rbac.js";

const VALID_ROLES = Object.keys(ROLE_PERMISSIONS);

const savedAddressSchema = new mongoose.Schema(
  {
    label: { type: String, default: "Home", trim: true, maxlength: 40 },
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    address: { type: String, required: true, trim: true, maxlength: 300 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    state: { type: String, required: true, trim: true, maxlength: 80 },
    pincode: { type: String, required: true, trim: true, maxlength: 10 },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    passwordHash: { type: String, default: "" },
    googleId: { type: String, default: "" },
    role: { type: String, enum: VALID_ROLES, default: "customer" },
    permissions: { type: [String], default: [] },
    phone: { type: String, default: "" },
    addresses: { type: [savedAddressSchema], default: [] },
    resetPasswordToken: { type: String, default: "" },
    resetPasswordExpires: { type: Date, default: null },
    // Phase 11: Loyalty Points Wallet
    loyaltyPoints: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", userSchema);
