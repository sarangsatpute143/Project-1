import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: String, default: "" },
    sku: { type: String, default: "" },
    variantId: { type: String, default: "" },
    name: { type: String, required: true },
    image: { type: String, default: "" },
    category: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    changedAt: { type: Date, default: Date.now },
    updatedBy: { type: String, default: "system" },
    note: { type: String, default: "" },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    notes: { type: String, default: "" },
    paymentMethod: {
      type: String,
      enum: ["COD", "PHONEPE", "GOOGLE_PAY"],
      default: "COD",
    },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Failed", "Refunded"],
      default: "Pending",
    },
    paymentId: { type: String, default: "" },
    gatewayName: { type: String, default: "" },
    gatewayOrderId: { type: String, default: "" },
    gatewayCheckoutUrl: { type: String, default: "" },
    stockDeducted: { type: Boolean, default: false },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true },
    delivery: { type: Number, required: true },
    couponCode: { type: String, default: "", uppercase: true, trim: true },
    discount: { type: Number, default: 0, min: 0 },
    walletPointsRedeemed: { type: Number, default: 0, min: 0 },
    walletDiscount: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true },
    status: {
      type: String,
      enum: [
        "Pending Payment",
        "Payment Review",
        "Received",
        "Confirmed",
        "Packed",
        "Shipped",
        "Delivered",
        "Cancelled",
      ],
      default: "Received",
    },
    // Phase 5: Shipment Tracking and Audit Trail
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    carrier: { type: String, default: "", trim: true },
    trackingNumber: { type: String, default: "", trim: true },
    trackingUrl: { type: String, default: "", trim: true },
    // Phase 15: Multi-Currency global support
    currency: { type: String, default: "INR", uppercase: true },
    exchangeRate: { type: Number, default: 1 },
    currencyTotal: { type: Number, default: 0 },
    // Phase 16: Multi-Warehouse inventory dispatch allocation
    allocatedWarehouse: { type: String, default: "WH-WEST" },
  },
  { timestamps: true }
);

// High-performance compound indexes for user orders and admin order tracking
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ gatewayOrderId: 1 });
orderSchema.index({ trackingNumber: 1 });
orderSchema.index({ allocatedWarehouse: 1 });

export default mongoose.models.Order || mongoose.model("Order", orderSchema);
