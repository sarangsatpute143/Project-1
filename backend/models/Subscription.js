import mongoose from "mongoose";

const subscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    productName: { type: String, required: true },
    variantSku: { type: String },
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, default: 1, min: 1 },
    frequency: {
      type: String,
      enum: ["DAILY", "WEEKLY", "BIWEEKLY", "MONTHLY"],
      default: "MONTHLY",
    },
    status: {
      type: String,
      enum: ["ACTIVE", "PAUSED", "CANCELLED"],
      default: "ACTIVE",
      index: true,
    },
    deliveryAddress: {
      fullName: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true },
      phone: { type: String, required: true },
    },
    paymentMethod: {
      type: String,
      enum: ["COD", "CARD", "UPI"],
      default: "COD",
    },
    nextBillingDate: {
      type: Date,
      required: true,
      index: true,
    },
    lastBilledDate: { type: Date },
    billingHistory: [
      {
        orderId: { type: String, required: true },
        billedAt: { type: Date, default: Date.now },
        amount: { type: Number, required: true },
        status: { type: String, default: "SUCCESS" },
      },
    ],
  },
  { timestamps: true }
);

const Subscription =
  mongoose.models.Subscription ||
  mongoose.model("Subscription", subscriptionSchema);

export default Subscription;

