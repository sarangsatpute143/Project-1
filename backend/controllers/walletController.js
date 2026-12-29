import mongoose from "mongoose";
import User from "../models/User.js";
import WalletTransaction from "../models/WalletTransaction.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

// 1 Loyalty point = ₹1 discount credit
const POINT_CASH_VALUE = 1;

/**
 * Get current customer's wallet balance and reward history
 */
export async function getWalletBalance(req, res, next) {
  try {
    const userId = req.user._id;

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(String(userId))) {
      const user = await User.findById(userId).select("loyaltyPoints");
      const transactions = await WalletTransaction.find({ userId })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean();

      const points = user?.loyaltyPoints || 0;

      return res.json({
        points,
        cashValue: points * POINT_CASH_VALUE,
        currency: "INR",
        transactions,
      });
    }

    return res.json({
      points: 50, // Development mock
      cashValue: 50 * POINT_CASH_VALUE,
      currency: "INR",
      transactions: [],
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Validate and calculate discount from redeeming wallet points
 */
export async function redeemWalletPoints(req, res, next) {
  try {
    const userId = req.user._id;
    const { points, orderSubtotal } = req.body || {};
    const pointsToRedeem = Math.max(0, parseInt(points) || 0);
    const subtotal = Number(orderSubtotal || 0);

    if (pointsToRedeem <= 0) {
      return res.status(400).json({ message: "Specify points to redeem." });
    }

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(String(userId))) {
      const user = await User.findById(userId).select("loyaltyPoints");
      const availablePoints = user?.loyaltyPoints || 0;

      if (pointsToRedeem > availablePoints) {
        return res.status(400).json({
          message: `Insufficient points. You have ${availablePoints} points available.`,
        });
      }

      const discount = Math.min(pointsToRedeem * POINT_CASH_VALUE, subtotal);

      return res.json({
        valid: true,
        pointsRedeemed: pointsToRedeem,
        discount,
        remainingPoints: availablePoints - pointsToRedeem,
      });
    }

    const discount = Math.min(pointsToRedeem * POINT_CASH_VALUE, subtotal);
    return res.json({
      valid: true,
      pointsRedeemed: pointsToRedeem,
      discount,
      remainingPoints: 0,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Award loyalty points upon order completion (1 point per ₹100 spent)
 */
export async function awardLoyaltyPoints(userId, orderTotal, orderId) {
  try {
    if (!isDatabaseConnected() || !mongoose.Types.ObjectId.isValid(String(userId))) {
      return null;
    }

    const pointsEarned = Math.floor(Number(orderTotal || 0) / 100);
    if (pointsEarned <= 0) return null;

    await User.findByIdAndUpdate(userId, {
      $inc: { loyaltyPoints: pointsEarned },
    });

    await WalletTransaction.create({
      userId,
      type: "earn",
      points: pointsEarned,
      orderId: String(orderId),
      description: `Earned ${pointsEarned} loyalty points from order #${orderId}`,
    });

    return pointsEarned;
  } catch (err) {
    console.warn("Failed to award loyalty points:", err.message);
    return null;
  }
}

