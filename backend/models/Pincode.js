import mongoose from "mongoose";

const pincodeSchema = new mongoose.Schema(
  {
    pincode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    zone: {
      type: String,
      enum: ["Metro", "Tier-1", "Tier-2", "Remote"],
      default: "Tier-1",
    },
    codAvailable: {
      type: Boolean,
      default: true,
    },
    estimatedDays: {
      type: Number,
      required: true,
      default: 3,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

pincodeSchema.index({ pincode: 1, active: 1 });

export default mongoose.models.Pincode || mongoose.model("Pincode", pincodeSchema);

