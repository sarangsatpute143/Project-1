import mongoose from "mongoose";
import Subscription from "../models/Subscription.js";
import Product from "../models/Product.js";
import { memoryProducts } from "../data/memoryStore.js";
import {
  calculateNextBillingDate,
  processDueSubscriptions,
  memorySubscriptions,
} from "../services/subscriptionWorker.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Customer subscribes to recurring order
 * POST /api/subscriptions
 */
export async function createSubscription(req, res, next) {
  try {
    const userId = String(req.user._id);
    const {
      productId,
      variantSku,
      quantity = 1,
      frequency = "MONTHLY",
      deliveryAddress,
      paymentMethod = "COD",
    } = req.body || {};

    if (!productId) {
      return res.status(400).json({ message: "Product ID is required." });
    }

    const validFrequencies = ["DAILY", "WEEKLY", "BIWEEKLY", "MONTHLY"];
    if (!validFrequencies.includes(frequency)) {
      return res.status(400).json({
        message: `Invalid frequency. Must be one of: ${validFrequencies.join(", ")}.`,
      });
    }

    let product = null;

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(productId)) {
      product = await Product.findById(productId);
    } else {
      product = memoryProducts.find((p) => String(p._id) === String(productId));
    }

    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    const unitPrice = Number(product.price);
    const numQty = Math.max(1, parseInt(quantity) || 1);
    const address = deliveryAddress || {
      fullName: req.user.name || "Customer",
      address: "123 Main Street",
      city: "Mumbai",
      state: "MH",
      postalCode: "400001",
      phone: "9876543210",
    };

    const nextBillingDate = calculateNextBillingDate(frequency, new Date());

    if (
      isDatabaseConnected() &&
      mongoose.Types.ObjectId.isValid(userId) &&
      mongoose.Types.ObjectId.isValid(productId)
    ) {
      const sub = await Subscription.create({
        userId,
        productId,
        productName: product.name,
        variantSku,
        unitPrice,
        quantity: numQty,
        frequency,
        status: "ACTIVE",
        deliveryAddress: address,
        paymentMethod,
        nextBillingDate,
        billingHistory: [],
      });

      return res.status(201).json({
        message: "Subscription created successfully.",
        subscription: sub,
      });
    }

    // In-memory fallback
    const sub = {
      _id: `sub_${Date.now()}`,
      userId,
      productId: String(productId),
      productName: product.name,
      variantSku,
      unitPrice,
      quantity: numQty,
      frequency,
      status: "ACTIVE",
      deliveryAddress: address,
      paymentMethod,
      nextBillingDate: nextBillingDate.toISOString(),
      billingHistory: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    memorySubscriptions.push(sub);

    return res.status(201).json({
      message: "Subscription created successfully.",
      subscription: sub,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Customer fetches their subscriptions
 * GET /api/subscriptions/my-subscriptions
 */
export async function getMySubscriptions(req, res, next) {
  try {
    const userId = String(req.user._id);

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(userId)) {
      const subscriptions = await Subscription.find({ userId })
        .sort({ createdAt: -1 })
        .lean();
      return res.json({ subscriptions });
    }

    const subscriptions = memorySubscriptions
      .filter((s) => String(s.userId) === userId)
      .reverse();

    return res.json({ subscriptions });
  } catch (error) {
    next(error);
  }
}

/**
 * Customer pauses subscription
 * PATCH /api/subscriptions/:id/pause
 */
export async function pauseSubscription(req, res, next) {
  try {
    const { id } = req.params;
    const userId = String(req.user._id);

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(id)) {
      const sub = await Subscription.findOne({ _id: id, userId });
      if (!sub) return res.status(404).json({ message: "Subscription not found." });

      sub.status = "PAUSED";
      await sub.save();
      return res.json({ message: "Subscription paused.", subscription: sub });
    }

    const sub = memorySubscriptions.find(
      (s) => String(s._id) === String(id) && String(s.userId) === userId
    );
    if (!sub) return res.status(404).json({ message: "Subscription not found." });

    sub.status = "PAUSED";
    sub.updatedAt = new Date().toISOString();
    return res.json({ message: "Subscription paused.", subscription: sub });
  } catch (error) {
    next(error);
  }
}

/**
 * Customer resumes subscription
 * PATCH /api/subscriptions/:id/resume
 */
export async function resumeSubscription(req, res, next) {
  try {
    const { id } = req.params;
    const userId = String(req.user._id);

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(id)) {
      const sub = await Subscription.findOne({ _id: id, userId });
      if (!sub) return res.status(404).json({ message: "Subscription not found." });

      sub.status = "ACTIVE";
      if (new Date(sub.nextBillingDate) < new Date()) {
        sub.nextBillingDate = calculateNextBillingDate(sub.frequency, new Date());
      }
      await sub.save();
      return res.json({ message: "Subscription resumed.", subscription: sub });
    }

    const sub = memorySubscriptions.find(
      (s) => String(s._id) === String(id) && String(s.userId) === userId
    );
    if (!sub) return res.status(404).json({ message: "Subscription not found." });

    sub.status = "ACTIVE";
    if (new Date(sub.nextBillingDate) < new Date()) {
      sub.nextBillingDate = calculateNextBillingDate(sub.frequency, new Date()).toISOString();
    }
    sub.updatedAt = new Date().toISOString();
    return res.json({ message: "Subscription resumed.", subscription: sub });
  } catch (error) {
    next(error);
  }
}

/**
 * Customer cancels subscription
 * DELETE /api/subscriptions/:id
 */
export async function cancelSubscription(req, res, next) {
  try {
    const { id } = req.params;
    const userId = String(req.user._id);

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(id)) {
      const sub = await Subscription.findOne({ _id: id, userId });
      if (!sub) return res.status(404).json({ message: "Subscription not found." });

      sub.status = "CANCELLED";
      await sub.save();
      return res.json({ message: "Subscription cancelled.", subscription: sub });
    }

    const sub = memorySubscriptions.find(
      (s) => String(s._id) === String(id) && String(s.userId) === userId
    );
    if (!sub) return res.status(404).json({ message: "Subscription not found." });

    sub.status = "CANCELLED";
    sub.updatedAt = new Date().toISOString();
    return res.json({ message: "Subscription cancelled.", subscription: sub });
  } catch (error) {
    next(error);
  }
}

/**
 * Admin / Support fetches paginated subscriptions across all customers
 * GET /api/subscriptions/admin/all
 */
export async function listAllSubscriptionsAdmin(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query?.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query?.limit) || 10));
    const status = String(req.query?.status || "").trim().toUpperCase();
    const skip = (page - 1) * limit;

    if (isDatabaseConnected()) {
      const filter =
        status && ["ACTIVE", "PAUSED", "CANCELLED"].includes(status)
          ? { status }
          : {};
      const [total, subscriptions] = await Promise.all([
        Subscription.countDocuments(filter),
        Subscription.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
      ]);

      return res.json({
        subscriptions,
        total,
        page,
        pages: Math.ceil(total / limit) || 1,
        limit,
      });
    }

    const all = [...memorySubscriptions].reverse();
    const filtered =
      status && ["ACTIVE", "PAUSED", "CANCELLED"].includes(status)
        ? all.filter((s) => s.status === status)
        : all;

    return res.json({
      subscriptions: filtered.slice(skip, skip + limit),
      total: filtered.length,
      page,
      pages: Math.ceil(filtered.length / limit) || 1,
      limit,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Admin triggers on-demand billing run for due subscriptions
 * POST /api/subscriptions/admin/process-due
 */
export async function triggerBillingRun(req, res, next) {
  try {
    const result = await processDueSubscriptions();
    return res.json({
      message: `Subscription billing run completed: ${result.ordersGenerated} order(s) generated.`,
      result,
    });
  } catch (error) {
    next(error);
  }
}

