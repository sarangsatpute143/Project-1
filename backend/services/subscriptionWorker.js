import mongoose from "mongoose";
import Subscription from "../models/Subscription.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { memoryOrders, memoryProducts } from "../data/memoryStore.js";
import { emitNewOrder } from "./socketService.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

export const memorySubscriptions = [];

export function calculateNextBillingDate(frequency, fromDate = new Date()) {
  const next = new Date(fromDate);
  switch (frequency) {
    case "DAILY":
      next.setDate(next.getDate() + 1);
      break;
    case "WEEKLY":
      next.setDate(next.getDate() + 7);
      break;
    case "BIWEEKLY":
      next.setDate(next.getDate() + 14);
      break;
    case "MONTHLY":
    default:
      next.setMonth(next.getMonth() + 1);
      break;
  }
  return next;
}

/**
 * Scans active subscriptions and generates recurring orders for due schedules.
 */
export async function processDueSubscriptions() {
  const now = new Date();
  let ordersGenerated = 0;

  if (isDatabaseConnected()) {
    const dueSubscriptions = await Subscription.find({
      status: "ACTIVE",
      nextBillingDate: { $lte: now },
    });

    for (const sub of dueSubscriptions) {
      try {
        const totalAmount = sub.unitPrice * sub.quantity;
        const orderNumber = `SUB-${Math.floor(100000 + Math.random() * 900000)}`;

        const order = await Order.create({
          orderNumber,
          userId: sub.userId,
          orderItems: [
            {
              productId: sub.productId,
              name: sub.productName,
              price: sub.unitPrice,
              quantity: sub.quantity,
              image:
                "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500",
            },
          ],
          shippingAddress: sub.deliveryAddress,
          paymentMethod: sub.paymentMethod,
          paymentStatus: sub.paymentMethod === "COD" ? "Pending" : "Completed",
          orderStatus: "Processing",
          totalPrice: totalAmount,
          currency: "INR",
          statusHistory: [
            {
              status: "Processing",
              note: `Automated recurring order from Subscription ${sub._id}`,
              updatedAt: new Date(),
            },
          ],
        });

        // Decrement product inventory
        await Product.findByIdAndUpdate(sub.productId, {
          $inc: { stock: -sub.quantity },
        });

        // Update subscription record
        sub.lastBilledDate = now;
        sub.nextBillingDate = calculateNextBillingDate(sub.frequency, now);
        sub.billingHistory.push({
          orderId: String(order._id),
          billedAt: now,
          amount: totalAmount,
          status: "SUCCESS",
        });
        await sub.save();

        emitNewOrder(order);
        ordersGenerated++;
      } catch (err) {
        console.error(
          `Failed recurring order for sub ${sub._id}:`,
          err.message,
        );
      }
    }
  } else {
    // In-memory processor
    for (const sub of memorySubscriptions) {
      if (sub.status === "ACTIVE" && new Date(sub.nextBillingDate) <= now) {
        const totalAmount = sub.unitPrice * sub.quantity;
        const orderNumber = `SUB-${Math.floor(100000 + Math.random() * 900000)}`;

        const order = {
          _id: `ord_sub_${Date.now()}`,
          orderNumber,
          userId: sub.userId,
          orderItems: [
            {
              productId: sub.productId,
              name: sub.productName,
              price: sub.unitPrice,
              quantity: sub.quantity,
              image:
                "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500",
            },
          ],
          shippingAddress: sub.deliveryAddress,
          paymentMethod: sub.paymentMethod,
          paymentStatus: sub.paymentMethod === "COD" ? "Pending" : "Completed",
          orderStatus: "Processing",
          totalPrice: totalAmount,
          currency: "INR",
          statusHistory: [
            {
              status: "Processing",
              note: `Automated recurring order from Subscription ${sub._id}`,
              updatedAt: now.toISOString(),
            },
          ],
          createdAt: now.toISOString(),
        };

        memoryOrders.push(order);

        // Decrement memory stock
        const p = memoryProducts.find(
          (mp) => String(mp._id) === String(sub.productId),
        );
        if (p && p.stock) {
          p.stock = Math.max(0, p.stock - sub.quantity);
        }

        sub.lastBilledDate = now.toISOString();
        sub.nextBillingDate = calculateNextBillingDate(
          sub.frequency,
          now,
        ).toISOString();
        sub.billingHistory = sub.billingHistory || [];
        sub.billingHistory.push({
          orderId: order._id,
          billedAt: now.toISOString(),
          amount: totalAmount,
          status: "SUCCESS",
        });

        emitNewOrder(order);
        ordersGenerated++;
      }
    }
  }

  return { ordersGenerated, processedAt: now };
}

let schedulerInterval = null;

export function startSubscriptionScheduler(intervalMinutes = 60) {
  if (schedulerInterval) return;
  schedulerInterval = setInterval(
    () => {
      processDueSubscriptions().catch((err) =>
        console.error("Subscription scheduler error:", err.message),
      );
    },
    intervalMinutes * 60 * 1000,
  );
  if (typeof schedulerInterval.unref === "function") {
    schedulerInterval.unref();
  }
}
