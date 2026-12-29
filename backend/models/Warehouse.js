import mongoose from "mongoose";

const warehouseSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: true,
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
      uppercase: true,
    },
    pincode: {
      type: String,
      required: true,
      trim: true,
    },
    serviceableRegions: {
      type: [String],
      default: [],
    },
    capacity: {
      type: Number,
      default: 10000,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

warehouseSchema.index({ code: 1, active: 1 });

export default mongoose.models.Warehouse || mongoose.model("Warehouse", warehouseSchema);

