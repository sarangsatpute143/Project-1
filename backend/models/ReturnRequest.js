import mongoose from "mongoose";

const returnItemSchema = new mongoose.Schema(
  {
    productId: {
      type: String,
      required: true,
    },
    productName: { type: String, required: true },
    variantSku: { type: String },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    reason: {
      type: String,
      required: true,
      enum: [
        "DEFECTIVE_OR_DAMAGED",
        "WRONG_ITEM_RECEIVED",
        "SIZE_OR_FIT_ISSUE",
        "ITEM_NOT_AS_DESCRIBED",
        "CHANGED_MIND",
        "OTHER",
      ],
    },
    customerComments: { type: String, default: "" },
  },
  { _id: false }
);

const returnRequestSchema = new mongoose.Schema(
  {
    returnNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    orderId: {
      type: String,
      required: true,
      index: true,
    },
    orderNumber: { type: String, required: true },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    items: [returnItemSchema],
    type: {
      type: String,
      enum: ["RETURN", "EXCHANGE"],
      default: "RETURN",
    },
    exchangeVariantSku: { type: String },
    status: {
      type: String,
      enum: [
        "REQUESTED",
        "APPROVED",
        "PICKUP_SCHEDULED",
        "IN_TRANSIT",
        "INSPECTED",
        "REFUNDED",
        "REPLACED",
        "REJECTED",
      ],
      default: "REQUESTED",
      index: true,
    },
    carrier: { type: String, default: "Delhivery Surface" },
    trackingNumber: { type: String },
    pickupAddress: {
      fullName: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true },
      phone: { type: String, required: true },
    },
    refundAmount: { type: Number, default: 0 },
    restockApproved: { type: Boolean, default: false },
    adminNotes: { type: String, default: "" },
    rejectionReason: { type: String },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

const ReturnRequest =
  mongoose.models.ReturnRequest ||
  mongoose.model("ReturnRequest", returnRequestSchema);

export default ReturnRequest;
