import mongoose from "mongoose";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import { memoryProducts, memoryOrders } from "../data/memoryStore.js";
import { sendOrderConfirmation } from "./emailService.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

function createError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function sendConfirmationEmail(order) {
  try {
    await sendOrderConfirmation(order);
  } catch (error) {
    console.warn("Order email skipped:", error?.message || error);
  }
}

export async function getOrderById(id) {
  if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(String(id))) {
    const order = await Order.findById(id);
    if (order) return order;
  }

  return (
    memoryOrders.find((order) => String(order._id) === String(id)) || null
  );
}

export async function saveGatewayDetails(id, fields) {
  if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(String(id))) {
    const updated = await Order.findByIdAndUpdate(
      id,
      { $set: fields },
      { new: true, runValidators: true }
    );
    if (updated) return updated;
  }

  const order = memoryOrders.find(
    (item) => String(item._id) === String(id)
  );

  if (!order) {
    return null;
  }

  Object.assign(order, fields);
  return order;
}

export async function markOrderPaymentFailed(id) {
  const order = await getOrderById(id);

  // Leave an already-paid order unchanged.
  if (!order || order.paymentStatus === "Paid") {
    return order;
  }

  return saveGatewayDetails(id, {
    paymentStatus: "Failed",
    status: "Cancelled",
  });
}

export async function markOrderPaid(id, paymentDetails) {
  const order = await getOrderById(id);

  if (!order) {
    throw createError("Order not found.", 404);
  }

  if (order.paymentStatus === "Paid") {
    return { order, alreadyPaid: true };
  }

  const onlinePaymentMethods = ["PHONEPE", "GOOGLE_PAY"];

  if (!onlinePaymentMethods.includes(order.paymentMethod)) {
    throw createError(
      "This order is not waiting for an online payment.",
      409
    );
  }

  if (isDatabaseConnected()) {
    return markMongoOrderPaid(order, paymentDetails);
  }

  return markMemoryOrderPaid(order, paymentDetails);
}

async function checkMongoStock(items) {
  return Promise.all(
    (items || []).map(async (item) => {
      const quantity = Number(item.quantity);

      const product = await Product.findOne({
        _id: item.productId,
        active: true,
      })
        .select("_id stock")
        .lean();

      return {
        productId: item.productId,
        quantity,
        available: Boolean(
          product && Number(product.stock) >= quantity
        ),
      };
    })
  );
}

async function deductMongoStock(inventory) {
  const successfullyUpdatedItems = [];

  for (const item of inventory) {
    const result = await Product.updateOne(
      {
        _id: item.productId,
        active: true,
        stock: { $gte: item.quantity },
      },
      {
        $inc: { stock: -item.quantity },
      }
    );

    if (result.modifiedCount !== 1) {
      // Restore stock already deducted for this order.
      for (const updatedItem of successfullyUpdatedItems) {
        await Product.updateOne(
          { _id: updatedItem.productId },
          { $inc: { stock: updatedItem.quantity } }
        );
      }

      return false;
    }

    successfullyUpdatedItems.push(item);
  }

  return true;
}

async function markMongoOrderPaid(order, paymentDetails) {
  const inventory = await checkMongoStock(order.items);
  const hasEnoughStock = inventory.every((item) => item.available);

  // Claim the order so a repeated payment callback cannot deduct stock twice.
  const updatedOrder = await Order.findOneAndUpdate(
    {
      _id: order._id,
      paymentStatus: { $ne: "Paid" },
    },
    {
      $set: {
        paymentStatus: "Paid",
        paymentId: String(paymentDetails.paymentId || ""),
        gatewayName: paymentDetails.gatewayName || order.gatewayName,
        status: hasEnoughStock ? "Received" : "Payment Review",
      },
    },
    { new: true }
  );

  if (!updatedOrder) {
    const latestOrder = await Order.findById(order._id);
    return { order: latestOrder, alreadyPaid: true };
  }

  if (hasEnoughStock && !updatedOrder.stockDeducted) {
    const stockWasDeducted = await deductMongoStock(inventory);

    if (!stockWasDeducted) {
      await Order.updateOne(
        { _id: order._id },
        { $set: { status: "Payment Review" } }
      );
    } else {
      await Order.updateOne(
        { _id: order._id },
        { $set: { stockDeducted: true } }
      );

      await sendConfirmationEmail(updatedOrder.toObject());
    }
  }

  const latestOrder = await Order.findById(order._id);
  return { order: latestOrder, alreadyPaid: false };
}

async function markMemoryOrderPaid(order, paymentDetails) {
  const items = order.items || [];
  let hasEnoughStock = true;

  // Check that every ordered product has enough stock.
  for (const item of items) {
    const product = memoryProducts.find(
      (entry) =>
        String(entry._id) === String(item.productId) &&
        entry.active !== false
    );

    if (!product || Number(product.stock) < Number(item.quantity)) {
      hasEnoughStock = false;
      break;
    }
  }

  order.paymentStatus = "Paid";
  order.paymentId = String(paymentDetails.paymentId || "");
  order.gatewayName = paymentDetails.gatewayName || order.gatewayName;
  order.status = hasEnoughStock ? "Received" : "Payment Review";

  if (hasEnoughStock && !order.stockDeducted) {
    for (const item of items) {
      const product = memoryProducts.find(
        (entry) => String(entry._id) === String(item.productId)
      );

      if (product) {
        product.stock = Math.max(
          0,
          Number(product.stock) - Number(item.quantity)
        );
      }
    }

    order.stockDeducted = true;
    await sendConfirmationEmail(order);
  }

  return { order, alreadyPaid: false };
}