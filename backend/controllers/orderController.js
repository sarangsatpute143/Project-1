import mongoose from "mongoose";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import Coupon from "../models/Coupon.js";
import User from "../models/User.js";
import WalletTransaction from "../models/WalletTransaction.js";
import { memoryProducts, memoryOrders } from "../data/memoryStore.js";
import { sendOrderConfirmation } from "../services/emailService.js";
import {
  getOrderById,
  saveGatewayDetails,
  markOrderPaid,
  markOrderPaymentFailed,
} from "../services/orderService.js";
import {
  createPhonePeCheckout,
  getPhonePeStatus,
  createRazorpayOrder,
  verifyRazorpaySignature,
  isGatewayConfigured,
} from "../services/paymentGatewayService.js";
import {
  emitNewOrder,
  emitOrderStatusUpdate,
} from "../services/socketService.js";
import { determineOptimalWarehouse } from "./warehouseController.js";
import { userHasPermission } from "../middleware/rbac.js";

const ONLINE_PAYMENT_METHODS = ["PHONEPE", "GOOGLE_PAY"];

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

async function findActiveProduct(productId, session = null) {
  if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(String(productId))) {
    const query = Product.findOne({
      _id: productId,
      active: true,
    });
    if (session) query.session(session);
    const product = await query;
    if (product) return product;
  }

  return memoryProducts.find(
    (product) =>
      String(product._id) === String(productId) && product.active !== false,
  );
}

// Reduce stock in MongoDB with optional ACID session support
async function deductMongoStock(items, session = null) {
  const updatedItems = [];

  for (const item of items) {
    if (!mongoose.Types.ObjectId.isValid(String(item.productId))) {
      continue;
    }

    const options = session ? { session } : {};
    const result = await Product.updateOne(
      {
        _id: item.productId,
        stock: { $gte: item.quantity },
      },
      {
        $inc: { stock: -item.quantity },
      },
      options
    );

    if (result.modifiedCount !== 1) {
      // Rollback updates made so far if not inside an active transaction
      if (!session) {
        for (const previousItem of updatedItems) {
          await Product.updateOne(
            { _id: previousItem.productId },
            { $inc: { stock: previousItem.quantity } }
          );
        }
      }

      return false;
    }

    updatedItems.push(item);
  }

  return true;
}

export async function createOrder(req, res, next) {
  let session = null;
  try {
    const body = req.body || {};

    const name = String(body.name || "").trim();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const phone = String(body.phone || "").trim();
    const address = String(body.address || "").trim();
    const city = String(body.city || "").trim();
    const state = String(body.state || "").trim();
    const pincode = String(body.pincode || "");
    const notes = String(body.notes || "").slice(0, 800);
    const items = body.items || [];
    const paymentMethod = String(body.paymentMethod || "COD").toUpperCase();
    const requestedCoupon = String(body.couponCode || "").trim().toUpperCase();
    const requestedWalletPoints = Math.max(0, parseInt(body.redeemPoints) || 0);

    const hasValidEmail = /^\S+@\S+\.\S+$/.test(email);
    const hasValidPincode = /^\d{6}$/.test(pincode);

    if (
      name.length === 0 ||
      !hasValidEmail ||
      phone.length === 0 ||
      address.length === 0 ||
      city.length === 0 ||
      state.length === 0 ||
      !hasValidPincode
    ) {
      return res.status(400).json({
        message: "Please complete all required contact and delivery details.",
      });
    }

    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return res.status(400).json({
        message: "Your cart is empty or contains too many items.",
      });
    }

    const isOnlinePayment = ONLINE_PAYMENT_METHODS.includes(paymentMethod);

    if (paymentMethod !== "COD" && !isOnlinePayment) {
      return res.status(400).json({
        message: "Choose Cash on Delivery, PhonePe, or Google Pay / UPI.",
      });
    }

    if (paymentMethod === "PHONEPE" && !isGatewayConfigured("phonepe")) {
      return res.status(503).json({
        message: "PhonePe is not configured. Add its credentials to .env.",
      });
    }

    if (paymentMethod === "GOOGLE_PAY" && !isGatewayConfigured("razorpay")) {
      return res.status(503).json({
        message: "Google Pay / UPI requires Razorpay credentials in .env.",
      });
    }

    // Clean and validate items from authoritative product storage
    const cleanItems = [];

    for (const cartItem of items) {
      const productId = String(cartItem?.productId || "");
      const product = await findActiveProduct(productId);

      if (!product) {
        return res.status(400).json({
          message:
            "A product in your cart is no longer available. Refresh and try again.",
        });
      }

      const quantity = Number(cartItem.quantity);

      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        return res.status(400).json({
          message: "Invalid item quantity.",
        });
      }

      if (Number(product.stock) < quantity) {
        return res.status(409).json({
          message: `${product.name} does not have enough stock.`,
        });
      }

      cleanItems.push({
        productId: String(product._id),
        name: product.name,
        image: product.image || product.images?.[0] || "",
        category: product.category || "",
        price: Number(product.price),
        quantity,
      });
    }

    const subtotal = cleanItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );
    const delivery = subtotal >= 999 ? 0 : 49;

    // Apply Coupon Code if provided
    let couponDiscount = 0;
    let couponCode = "";

    if (requestedCoupon) {
      if (isDatabaseConnected()) {
        const coupon = await Coupon.findOne({
          code: requestedCoupon,
          active: true,
        });

        if (coupon) {
          const isExpired = coupon.expiresAt && new Date(coupon.expiresAt) < new Date();
          const limitReached =
            coupon.usageLimit > 0 && coupon.usageCount >= coupon.usageLimit;
          const meetsMin = subtotal >= (coupon.minOrderAmount || 0);

          if (!isExpired && !limitReached && meetsMin) {
            couponCode = coupon.code;
            if (coupon.discountType === "percentage") {
              couponDiscount = Math.round((subtotal * coupon.value) / 100);
              if (coupon.maxDiscount > 0) {
                couponDiscount = Math.min(couponDiscount, coupon.maxDiscount);
              }
            } else {
              couponDiscount = Math.min(coupon.value, subtotal);
            }

            // Increment coupon usage
            await Coupon.updateOne(
              { _id: coupon._id },
              { $inc: { usageCount: 1 } }
            );
          }
        }
      } else if (requestedCoupon === "WELCOME10") {
        couponCode = "WELCOME10";
        couponDiscount = Math.round((subtotal * 10) / 100);
      }
    }

    const validMongoUserId =
      req.user?._id && mongoose.Types.ObjectId.isValid(String(req.user._id))
        ? req.user._id
        : null;

    // Validate optional loyalty wallet redemption (1 point = Rs 1)
    let walletPointsRedeemed = 0;
    let walletDiscount = 0;

    if (requestedWalletPoints > 0) {
      if (!req.user) {
        return res.status(401).json({
          message: "Please sign in to redeem loyalty points.",
        });
      }

      const maxRedeemable = Math.max(0, subtotal - couponDiscount);
      if (maxRedeemable > 0) {
        const pointsToUse = Math.min(requestedWalletPoints, maxRedeemable);
        if (isDatabaseConnected() && validMongoUserId) {
          const customer = await User.findById(validMongoUserId)
            .select("loyaltyPoints")
            .lean();
          const availablePoints = customer?.loyaltyPoints || 0;
          if (pointsToUse > availablePoints) {
            return res.status(400).json({
              message: `Insufficient points. You have ${availablePoints} points available.`,
            });
          }
        }
        walletPointsRedeemed = pointsToUse;
        walletDiscount = pointsToUse;
      }
    }

    const discount = couponDiscount + walletDiscount;
    const total = Math.max(0, subtotal - discount) + delivery;

    const initialStatus = isOnlinePayment ? "Pending Payment" : "Received";
    const optimalWarehouse = determineOptimalWarehouse(state, pincode);

    const orderData = {
      userId: validMongoUserId,
      name,
      email,
      phone,
      address,
      city,
      state,
      pincode,
      notes,
      paymentMethod,
      paymentStatus: "Pending",
      paymentId: "",
      gatewayName: "",
      gatewayOrderId: "",
      gatewayCheckoutUrl: "",
      stockDeducted: false,
      items: cleanItems,
      subtotal,
      delivery,
      couponCode,
      discount,
      walletPointsRedeemed,
      walletDiscount,
      total,
      status: initialStatus,
      statusHistory: [
        {
          status: initialStatus,
          changedAt: new Date(),
          updatedBy: req.user?.email || "customer",
          note: "Order placed",
        },
      ],
      carrier: "",
      trackingNumber: "",
      trackingUrl: "",
      currency: "INR",
      exchangeRate: 1,
      currencyTotal: total,
      allocatedWarehouse: optimalWarehouse.code,
    };

    let order;

    if (isDatabaseConnected()) {
      // Start transaction if supported by MongoDB deployment
      try {
        session = await mongoose.startSession();
        session.startTransaction();
      } catch {
        session = null;
      }

      if (!isOnlinePayment) {
        const stockWasDeducted = await deductMongoStock(cleanItems, session);

        if (!stockWasDeducted) {
          if (session) {
            await session.abortTransaction();
            session.endSession();
          }
          return res.status(409).json({
            message:
              "Stock changed while checking out. Refresh your cart and try again.",
          });
        }
        orderData.stockDeducted = true;
      }

      if (walletPointsRedeemed > 0 && validMongoUserId) {
        const walletOptions = session ? { session } : {};
        const walletDeducted = await User.updateOne(
          {
            _id: validMongoUserId,
            loyaltyPoints: { $gte: walletPointsRedeemed },
          },
          { $inc: { loyaltyPoints: -walletPointsRedeemed } },
          walletOptions,
        );

        if (walletDeducted.modifiedCount !== 1) {
          if (session) {
            await session.abortTransaction();
            session.endSession();
          } else if (!isOnlinePayment) {
            for (const item of cleanItems) {
              if (mongoose.Types.ObjectId.isValid(String(item.productId))) {
                await Product.updateOne(
                  { _id: item.productId },
                  { $inc: { stock: item.quantity } },
                );
              }
            }
          }
          return res.status(400).json({
            message: "Insufficient loyalty points for redemption.",
          });
        }
      }

      const createdOrders = await Order.create([orderData], {
        session: session || undefined,
      });
      order = createdOrders[0];

      if (walletPointsRedeemed > 0 && validMongoUserId) {
        await WalletTransaction.create(
          [
            {
              userId: validMongoUserId,
              type: "redeem",
              points: walletPointsRedeemed,
              orderId: String(order._id),
              description: `Redeemed ${walletPointsRedeemed} loyalty points on order #${order._id}`,
            },
          ],
          session ? { session } : undefined,
        );
      }

      if (session) {
        await session.commitTransaction();
        session.endSession();
      }
    } else {
      order = {
        ...orderData,
        userId: req.user?._id || null,
        _id: `MH${Date.now().toString().slice(-8)}`,
        createdAt: new Date().toISOString(),
      };

      memoryOrders.unshift(order);

      if (!isOnlinePayment) {
        for (const item of cleanItems) {
          const product = memoryProducts.find(
            (entry) => String(entry._id) === String(item.productId),
          );

          if (product) {
            product.stock = Math.max(0, Number(product.stock) - item.quantity);
          }
        }

        order.stockDeducted = true;
      }
    }

    if (!isOnlinePayment) {
      try {
        await sendOrderConfirmation(order);
      } catch (error) {
        console.warn("Order email skipped:", error?.message || error);
      }
    }

    const message = isOnlinePayment
      ? "Order created. Complete payment to confirm it."
      : "Order received.";

    // Real-Time WebSocket broadcast to store administrators (Phase 9)
    try {
      emitNewOrder(order);
    } catch {
      // ignore broadcast failure
    }

    return res.status(201).json({ message, order });
  } catch (error) {
    if (session) {
      try {
        await session.abortTransaction();
        session.endSession();
      } catch {
        // ignore rollback errors
      }
    }
    next(error);
  }
}

export async function listMyOrders(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    let orders = [];
    let total = 0;

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(String(req.user._id))) {
      total = await Order.countDocuments({ userId: req.user._id });
      orders = await Order.find({ userId: req.user._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();
    } else {
      const filtered = memoryOrders.filter(
        (order) => String(order.userId) === String(req.user._id),
      );
      total = filtered.length;
      orders = filtered.slice(skip, skip + limit);
    }

    return res.json({
      orders,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit) || 1,
        limit,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getOrderByIdHandler(req, res, next) {
  try {
    const orderId = req.params.id;
    const order = await getOrderById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    // Customer can only view their own order; admin can view any order
    if (order.userId) {
      if (!req.user) {
        return res.status(401).json({ message: "Please sign in to view this order." });
      }
      if (!userHasPermission(req.user, "orders:read") && String(order.userId) !== String(req.user._id)) {
        return res.status(403).json({ message: "Access denied to this order." });
      }
    }

    return res.json({ order });
  } catch (error) {
    next(error);
  }
}

export async function listAllOrders(req, res, next) {
  try {
    const { status, search } = req.query || {};
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;
    const cleanSearch = String(search || "").trim();

    let orders;
    let total = 0;

    if (isDatabaseConnected()) {
      const filter = status ? { status } : {};
      if (cleanSearch) {
        const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.$or = [
          { name: { $regex: escaped, $options: "i" } },
          { email: { $regex: escaped, $options: "i" } },
          {
            $expr: {
              $regexMatch: {
                input: { $toString: "$_id" },
                regex: escaped,
                options: "i",
              },
            },
          },
        ];
      }
      total = await Order.countDocuments(filter);
      orders = await Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();
    } else {
      let filtered = status
        ? memoryOrders.filter((o) => o.status === status)
        : memoryOrders;
      if (cleanSearch) {
        const q = cleanSearch.toLowerCase();
        filtered = filtered.filter(
          (o) =>
            String(o._id || o.id || "").toLowerCase().includes(q) ||
            String(o.name || "").toLowerCase().includes(q) ||
            String(o.email || "").toLowerCase().includes(q)
        );
      }
      total = filtered.length;
      orders = filtered.slice(skip, skip + limit);
    }

    return res.json({
      orders,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit) || 1,
        limit,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateOrderStatus(req, res, next) {
  try {
    const orderId = req.params.id;
    const { status, note, carrier, trackingNumber, trackingUrl } = req.body || {};

    const validStatuses = [
      "Pending Payment",
      "Payment Review",
      "Received",
      "Confirmed",
      "Packed",
      "Shipped",
      "Delivered",
      "Cancelled",
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status value." });
    }

    const historyEntry = {
      status,
      changedAt: new Date(),
      updatedBy: req.user?.role || "admin",
      note: String(note || "").trim(),
    };

    let updatedOrder;
    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(String(orderId))) {
      const updateFields = {
        status,
        ...(carrier && { carrier: String(carrier).trim() }),
        ...(trackingNumber && { trackingNumber: String(trackingNumber).trim() }),
        ...(trackingUrl && { trackingUrl: String(trackingUrl).trim() }),
      };

      updatedOrder = await Order.findByIdAndUpdate(
        orderId,
        {
          $set: updateFields,
          $push: { statusHistory: historyEntry },
        },
        { new: true }
      );
    } else {
      const order = memoryOrders.find((o) => String(o._id) === String(orderId));
      if (order) {
        order.status = status;
        if (carrier) order.carrier = carrier;
        if (trackingNumber) order.trackingNumber = trackingNumber;
        if (trackingUrl) order.trackingUrl = trackingUrl;
        if (!order.statusHistory) order.statusHistory = [];
        order.statusHistory.push(historyEntry);
        updatedOrder = order;
      }
    }

    if (!updatedOrder) {
      return res.status(404).json({ message: "Order not found." });
    }

    try {
      emitOrderStatusUpdate(orderId, updatedOrder);
    } catch {
      // ignore websocket errors
    }

    return res.json({
      message: "Order status updated successfully.",
      order: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
}

export async function cancelOrder(req, res, next) {
  try {
    const orderId = req.params.id;
    const reason = String(req.body?.reason || "Cancelled by customer").trim();
    const order = await getOrderById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    if (order.userId) {
      if (!req.user) {
        return res.status(401).json({ message: "Please sign in to cancel this order." });
      }
      if (!userHasPermission(req.user, "orders:status") && String(order.userId) !== String(req.user._id)) {
        return res.status(403).json({ message: "Access denied to this order." });
      }
    }

    if (!["Pending Payment", "Received"].includes(order.status)) {
      return res.status(400).json({
        message: `Order cannot be cancelled because it is already ${order.status.toLowerCase()}.`,
      });
    }

    if (order.stockDeducted) {
      if (isDatabaseConnected()) {
        for (const item of order.items || []) {
          await Product.updateOne(
            { _id: item.productId },
            { $inc: { stock: item.quantity } }
          );
        }
      } else {
        for (const item of order.items || []) {
          const prod = memoryProducts.find((p) => String(p._id) === String(item.productId));
          if (prod) prod.stock = Number(prod.stock || 0) + item.quantity;
        }
      }
    }

    const historyEntry = {
      status: "Cancelled",
      changedAt: new Date(),
      updatedBy: req.user?.role || "customer",
      note: reason,
    };

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(String(orderId))) {
      await Order.updateOne(
        { _id: orderId },
        {
          $set: { status: "Cancelled", stockDeducted: false },
          $push: { statusHistory: historyEntry },
        }
      );

      if (order.walletPointsRedeemed > 0 && order.userId) {
        await User.updateOne(
          { _id: order.userId },
          { $inc: { loyaltyPoints: order.walletPointsRedeemed } }
        );
        await WalletTransaction.create({
          userId: order.userId,
          type: "refund",
          points: order.walletPointsRedeemed,
          orderId: String(orderId),
          description: `Refunded ${order.walletPointsRedeemed} redeemed points from cancelled order #${orderId}`,
        });
      }
    } else {
      order.status = "Cancelled";
      order.stockDeducted = false;
      if (!order.statusHistory) order.statusHistory = [];
      order.statusHistory.push(historyEntry);
    }

    const updated = await getOrderById(orderId);
    try {
      emitOrderStatusUpdate(orderId, updated);
    } catch {
      // ignore websocket errors
    }
    return res.json({ message: "Order cancelled successfully.", order: updated });
  } catch (error) {
    next(error);
  }
}

export async function refundOrder(req, res, next) {
  try {
    const orderId = req.params.id;
    const note = String(req.body?.note || "Refund processed by store admin").trim();
    const order = await getOrderById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    if (order.paymentStatus === "Refunded") {
      return res.status(400).json({ message: "Order is already refunded." });
    }

    if (order.stockDeducted) {
      if (isDatabaseConnected()) {
        for (const item of order.items || []) {
          await Product.updateOne(
            { _id: item.productId },
            { $inc: { stock: item.quantity } }
          );
        }
      } else {
        for (const item of order.items || []) {
          const prod = memoryProducts.find((p) => String(p._id) === String(item.productId));
          if (prod) prod.stock = Number(prod.stock || 0) + item.quantity;
        }
      }
    }

    const historyEntry = {
      status: "Cancelled",
      changedAt: new Date(),
      updatedBy: "admin",
      note: `Refund issued: ${note}`,
    };

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(String(orderId))) {
      await Order.updateOne(
        { _id: orderId },
        {
          $set: {
            status: "Cancelled",
            paymentStatus: "Refunded",
            stockDeducted: false,
          },
          $push: { statusHistory: historyEntry },
        }
      );

      if (order.walletPointsRedeemed > 0 && order.userId) {
        await User.updateOne(
          { _id: order.userId },
          { $inc: { loyaltyPoints: order.walletPointsRedeemed } }
        );
        await WalletTransaction.create({
          userId: order.userId,
          type: "refund",
          points: order.walletPointsRedeemed,
          orderId: String(orderId),
          description: `Refunded ${order.walletPointsRedeemed} redeemed points from refunded order #${orderId}`,
        });
      }
    } else {
      order.status = "Cancelled";
      order.paymentStatus = "Refunded";
      order.stockDeducted = false;
      if (!order.statusHistory) order.statusHistory = [];
      order.statusHistory.push(historyEntry);
    }

    const updated = await getOrderById(orderId);
    try {
      emitOrderStatusUpdate(orderId, updated);
    } catch {
      // ignore websocket errors
    }
    return res.json({ message: "Order refunded and cancelled successfully.", order: updated });
  } catch (error) {
    next(error);
  }
}

export async function initiatePhonePePayment(req, res, next) {
  try {
    const orderId = req.params.id;
    const order = await getOrderById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    if (order.paymentStatus === "Paid") {
      return res.status(400).json({ message: "Order is already paid." });
    }

    const checkout = await createPhonePeCheckout(order);

    await saveGatewayDetails(orderId, {
      gatewayName: "PhonePe",
      gatewayOrderId: checkout.merchantOrderId,
      gatewayCheckoutUrl: checkout.redirectUrl,
    });

    return res.json({
      redirectUrl: checkout.redirectUrl,
      merchantOrderId: checkout.merchantOrderId,
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyPhonePePayment(req, res, next) {
  try {
    const orderId = req.params.id;
    const order = await getOrderById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    if (order.paymentStatus === "Paid") {
      return res.json({ success: true, message: "Order is already paid.", order });
    }

    const merchantOrderId = order.gatewayOrderId || req.body?.merchantOrderId;
    if (!merchantOrderId) {
      return res.status(400).json({ message: "Merchant order ID not found." });
    }

    const statusResponse = await getPhonePeStatus(merchantOrderId);
    const paymentState = statusResponse?.state || statusResponse?.code;

    if (paymentState === "COMPLETED" || paymentState === "PAYMENT_SUCCESS") {
      const transactionId =
        statusResponse?.data?.transactionId ||
        statusResponse?.transactionId ||
        merchantOrderId;

      const result = await markOrderPaid(orderId, {
        paymentId: transactionId,
        gatewayName: "PhonePe",
      });

      return res.json({
        success: true,
        message: "Payment verified successfully.",
        order: result.order,
      });
    } else if (paymentState === "FAILED") {
      await markOrderPaymentFailed(orderId);
      return res.status(400).json({
        success: false,
        message: "Payment failed at PhonePe.",
      });
    }

    return res.json({
      success: false,
      message: `Payment status is ${paymentState}.`,
      state: paymentState,
    });
  } catch (error) {
    next(error);
  }
}

export async function initiateRazorpayPayment(req, res, next) {
  try {
    const orderId = req.params.id;
    const order = await getOrderById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    if (order.paymentStatus === "Paid") {
      return res.status(400).json({ message: "Order is already paid." });
    }

    const razorpayOrder = await createRazorpayOrder(order);

    await saveGatewayDetails(orderId, {
      gatewayName: "Razorpay",
      gatewayOrderId: razorpayOrder.id,
    });

    return res.json({
      razorpayOrderId: razorpayOrder.id,
      keyId: process.env.RAZORPAY_KEY_ID,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyRazorpayPayment(req, res, next) {
  try {
    const orderId = req.params.id;
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        message: "Missing Razorpay payment verification details.",
      });
    }

    const isValid = verifyRazorpaySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature.",
      });
    }

    const result = await markOrderPaid(orderId, {
      paymentId: razorpay_payment_id,
      gatewayName: "Razorpay",
    });

    return res.json({
      success: true,
      message: "Payment verified successfully.",
      order: result.order,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Download itemized PDF Tax Invoice (Phase 14)
 */
export async function downloadInvoicePdf(req, res, next) {
  try {
    const orderId = req.params.id;
    const order = await getOrderById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    // Customer can only download their own invoice; admin can download any invoice
    if (order.userId) {
      if (!req.user) {
        return res.status(401).json({ message: "Please sign in to download this invoice." });
      }
      if (!userHasPermission(req.user, "orders:read") && String(order.userId) !== String(req.user._id)) {
        return res.status(403).json({ message: "Access denied to this invoice." });
      }
    }

    const { generateInvoicePdf } = await import("../services/invoiceService.js");

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="Invoice-${orderId}.pdf"`
    );

    return generateInvoicePdf(order, res);
  } catch (error) {
    next(error);
  }
}
