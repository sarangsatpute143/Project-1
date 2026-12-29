import crypto from "node:crypto";
import Order from "../models/Order.js";
import {
  getOrderById,
  saveGatewayDetails,
  markOrderPaid,
  markOrderPaymentFailed,
} from "../services/orderService.js";

import {
  isGatewayConfigured,
  createPhonePeCheckout,
  getPhonePeStatus,
  createRazorpayOrder,
  verifyRazorpaySignature,
  getRazorpayPayment,
} from "../services/paymentGatewayService.js";

function getOrderSummary(order) {
  return {
    _id: String(order._id),
    paymentStatus: order.paymentStatus,
    status: order.status,
  };
}

export async function createPhonePeOrder(req, res, next) {
  try {
    if (!isGatewayConfigured("phonepe")) {
      return res.status(503).json({
        message: "PhonePe is not configured.",
      });
    }

    const order = await getOrderById(req.body?.orderId);

    if (!order) {
      return res.status(404).json({
        message: "MarketHub order not found.",
      });
    }

    if (order.paymentMethod !== "PHONEPE") {
      return res.status(400).json({
        message: "This order is not configured for PhonePe.",
      });
    }

    if (order.paymentStatus === "Paid") {
      return res.status(409).json({
        message: "This order is already paid.",
      });
    }

    // Reuse the existing checkout session if one was already created.
    if (
      order.gatewayName === "PhonePe" &&
      order.gatewayOrderId &&
      order.gatewayCheckoutUrl
    ) {
      return res.json({
        merchantOrderId: order.gatewayOrderId,
        redirectUrl: order.gatewayCheckoutUrl,
      });
    }

    const checkout = await createPhonePeCheckout(order);

    await saveGatewayDetails(order._id, {
      gatewayName: "PhonePe",
      gatewayOrderId: checkout.merchantOrderId,
      gatewayCheckoutUrl: checkout.redirectUrl,
    });

    return res.json(checkout);
  } catch (error) {
    next(error);
  }
}

export async function phonePeStatus(req, res, next) {
  try {
    if (!isGatewayConfigured("phonepe")) {
      return res.status(503).json({
        message: "PhonePe is not configured.",
      });
    }

    const order = await getOrderById(req.params.orderId);

    if (!order) {
      return res.status(404).json({
        message: "MarketHub order not found.",
      });
    }

    if (order.paymentMethod !== "PHONEPE") {
      return res.status(400).json({
        message: "This order is not configured for PhonePe.",
      });
    }

    if (order.paymentStatus === "Paid") {
      return res.json({
        paid: true,
        state: "COMPLETED",
        order: getOrderSummary(order),
      });
    }

    if (order.gatewayName !== "PhonePe" || !order.gatewayOrderId) {
      return res.status(409).json({
        message: "No PhonePe payment session exists for this order.",
      });
    }

    const paymentStatus = await getPhonePeStatus(order.gatewayOrderId);
    const expectedAmount = Math.round(Number(order.total) * 100);

    if (Number(paymentStatus.amount) !== expectedAmount) {
      return res.status(409).json({
        message: "The payment amount does not match this order.",
      });
    }

    const paymentDetails = Array.isArray(paymentStatus.paymentDetails)
      ? paymentStatus.paymentDetails
      : [];

    const completedPayment = paymentDetails.find(
      (payment) =>
        payment.state === "COMPLETED" &&
        Number(payment.amount) === expectedAmount
    );

    if (paymentStatus.state === "COMPLETED" && completedPayment) {
      const result = await markOrderPaid(order._id, {
        paymentId:
          completedPayment.transactionId ||
          paymentStatus.orderId ||
          order.gatewayOrderId,
        gatewayName: "PhonePe",
      });

      return res.json({
        paid: true,
        state: "COMPLETED",
        order: getOrderSummary(result.order),
      });
    }

    if (paymentStatus.state === "FAILED") {
      await markOrderPaymentFailed(order._id);

      return res.json({
        paid: false,
        state: "FAILED",
        message: "PhonePe reports that the payment failed.",
      });
    }

    return res.json({
      paid: false,
      state: paymentStatus.state || "PENDING",
      message: "Payment is not confirmed yet. Check again shortly.",
    });
  } catch (error) {
    next(error);
  }
}

export async function createRazorpayOrderForCheckout(req, res, next) {
  try {
    if (!isGatewayConfigured("razorpay")) {
      return res.status(503).json({
        message: "Razorpay is not configured.",
      });
    }

    const order = await getOrderById(req.body?.orderId);

    if (!order) {
      return res.status(404).json({
        message: "MarketHub order not found.",
      });
    }

    if (order.paymentMethod !== "GOOGLE_PAY") {
      return res.status(400).json({
        message: "This order is not configured for Google Pay / UPI.",
      });
    }

    if (order.paymentStatus === "Paid") {
      return res.status(409).json({
        message: "This order is already paid.",
      });
    }

    // Reuse the Razorpay order if one was already created.
    if (order.gatewayName === "Razorpay" && order.gatewayOrderId) {
      return res.json({
        keyId: process.env.RAZORPAY_KEY_ID,
        order: {
          id: order.gatewayOrderId,
          amount: Math.round(Number(order.total) * 100),
          currency: "INR",
        },
      });
    }

    const razorpayOrder = await createRazorpayOrder(order);

    await saveGatewayDetails(order._id, {
      gatewayName: "Razorpay",
      gatewayOrderId: razorpayOrder.id,
    });

    return res.json({
      keyId: process.env.RAZORPAY_KEY_ID,
      order: razorpayOrder,
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyRazorpayPayment(req, res, next) {
  try {
    if (!isGatewayConfigured("razorpay")) {
      return res.status(503).json({
        message: "Razorpay is not configured.",
      });
    }

    const body = req.body || {};
    const {
      orderId,
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    } = body;

    if (
      !orderId ||
      !razorpayOrderId ||
      !razorpayPaymentId ||
      !razorpaySignature
    ) {
      return res.status(400).json({
        message: "Missing payment verification fields.",
      });
    }

    const order = await getOrderById(orderId);

    if (!order) {
      return res.status(404).json({
        message: "MarketHub order not found.",
      });
    }

    const paymentMatchesOrder =
      order.paymentMethod === "GOOGLE_PAY" &&
      order.gatewayName === "Razorpay" &&
      String(order.gatewayOrderId) === String(razorpayOrderId);

    if (!paymentMatchesOrder) {
      return res.status(400).json({
        verified: false,
        message: "The payment does not match this MarketHub order.",
      });
    }

    if (order.paymentStatus === "Paid") {
      return res.json({
        verified: true,
        paymentId: order.paymentId,
        order: getOrderSummary(order),
      });
    }

    const signatureIsValid = verifyRazorpaySignature(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature
    );

    if (!signatureIsValid) {
      return res.status(400).json({
        verified: false,
        message: "Payment signature verification failed.",
      });
    }

    const payment = await getRazorpayPayment(razorpayPaymentId);
    const expectedAmount = Math.round(Number(order.total) * 100);

    const paymentDetailsMatch =
      String(payment.order_id) === String(razorpayOrderId) &&
      Number(payment.amount) === expectedAmount &&
      payment.currency === "INR" &&
      payment.method === "upi";

    if (!paymentDetailsMatch) {
      return res.status(400).json({
        verified: false,
        message: "Razorpay payment details do not match the order.",
      });
    }

    if (payment.status !== "captured") {
      return res.status(409).json({
        verified: false,
        message: "Payment has not been captured yet.",
      });
    }

    const result = await markOrderPaid(order._id, {
      paymentId: razorpayPaymentId,
      gatewayName: "Razorpay",
    });

    return res.json({
      verified: true,
      paymentId: razorpayPaymentId,
      order: getOrderSummary(result.order),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Razorpay Webhook Handler for asynchronous payment capture
 */
export async function handleRazorpayWebhook(req, res, next) {
  try {
    const signature = req.headers["x-razorpay-signature"];
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (webhookSecret && signature) {
      const expectedSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(JSON.stringify(req.body))
        .digest("hex");

      if (expectedSignature !== signature) {
        return res.status(400).json({ status: "invalid_signature" });
      }
    }

    const event = req.body?.event;
    const payment = req.body?.payload?.payment?.entity;

    if (payment) {
      const razorpayOrderId = payment.order_id;
      const order = await Order.findOne({ gatewayOrderId: razorpayOrderId });

      if (order) {
        if (event === "payment.captured" || event === "order.paid") {
          await markOrderPaid(order._id, {
            paymentId: payment.id,
            gatewayName: "Razorpay",
          });
        } else if (event === "payment.failed") {
          await markOrderPaymentFailed(order._id);
        }
      }
    }

    return res.json({ status: "ok" });
  } catch (error) {
    next(error);
  }
}

/**
 * PhonePe Server-to-Server Callback Webhook Handler
 */
export async function handlePhonePeWebhook(req, res, next) {
  try {
    const responsePayload = req.body?.response;
    if (responsePayload) {
      const decoded = JSON.parse(
        Buffer.from(responsePayload, "base64").toString("utf-8")
      );
      const merchantOrderId = decoded?.data?.merchantOrderId;
      const paymentState = decoded?.code || decoded?.data?.state;

      if (merchantOrderId) {
        const order = await Order.findOne({ gatewayOrderId: merchantOrderId });
        if (order) {
          if (paymentState === "PAYMENT_SUCCESS" || paymentState === "COMPLETED") {
            await markOrderPaid(order._id, {
              paymentId: decoded.data?.transactionId || merchantOrderId,
              gatewayName: "PhonePe",
            });
          } else if (paymentState === "PAYMENT_ERROR" || paymentState === "FAILED") {
            await markOrderPaymentFailed(order._id);
          }
        }
      }
    }

    return res.json({ status: "ok" });
  } catch (error) {
    next(error);
  }
}