import mongoose from "mongoose";

const variantSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    attributes: {
      size: { type: String, default: "", trim: true },
      color: { type: String, default: "", trim: true },
      material: { type: String, default: "", trim: true },
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    compareAt: {
      type: Number,
      default: 0,
      min: 0,
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    image: {
      type: String,
      default: "",
    },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    category: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    compareAt: { type: Number, default: 0, min: 0 },
    rating: { type: Number, default: 4.7, min: 0, max: 5 },
    reviews: { type: Number, default: 0, min: 0 },
    badge: { type: String, default: "" },
    stock: { type: Number, default: 0, min: 0 },
    image: { type: String, required: true },
    // Phase 13: Multi-image gallery and variant matrix
    images: { type: [String], default: [] },
    sku: { type: String, default: "", trim: true, uppercase: true },
    variants: { type: [variantSchema], default: [] },
    description: { type: String, default: "", maxlength: 2000 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Indexes for fast searching, filtering, and sorting
productSchema.index({ name: "text", description: "text" });
productSchema.index({ category: 1, active: 1, price: 1 });
productSchema.index({ active: 1, createdAt: -1 });
productSchema.index({ "variants.sku": 1 });

export default mongoose.models.Product || mongoose.model("Product", productSchema);
