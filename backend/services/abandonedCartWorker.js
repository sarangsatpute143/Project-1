import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import User from "../models/User.js";
import { Resend } from "resend";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Scans for abandoned carts (> 2 hours old) and dispatches recovery emails
 */
export async function processAbandonedCarts() {
  if (!isDatabaseConnected()) {
    return { processed: 0, message: "Database not connected." };
  }

  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  // Find non-empty carts updated between 2 hours and 7 days ago
  const abandonedCarts = await Cart.find({
    updatedAt: { $gte: sevenDaysAgo, $lte: twoHoursAgo },
    "items.0": { $exists: true },
  })
    .populate({ path: "userId", select: "name email" })
    .populate({ path: "items.productId", select: "name price image" })
    .lean();

  let sentCount = 0;
  const apiKey = process.env.RESEND_API_KEY;
  const senderEmail = process.env.MAIL_FROM;

  for (const cart of abandonedCarts) {
    const user = cart.userId;
    if (!user || !user.email) continue;

    const itemCount = cart.items.length;
    const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173")
      .split(",")[0]
      .trim()
      .replace(/\/$/, "");
    const cartUrl = `${clientUrl}/cart`;

    // Only dispatch if Resend is configured
    if (apiKey && senderEmail) {
      try {
        const resend = new Resend(apiKey);
        await resend.emails.send({
          from: senderEmail,
          to: [user.email],
          subject: "Did you forget something in your MarketHub cart?",
          html: `
            <h2>Hi ${user.name || "Customer"},</h2>
            <p>You left ${itemCount} item(s) in your MarketHub shopping cart.</p>
            <p>Your items are reserved and waiting for you! Use coupon code <strong>WELCOME10</strong> at checkout to save on your order.</p>
            <p><a href="${cartUrl}" style="display:inline-block;padding:10px 20px;background:#16a34a;color:#fff;text-decoration:none;border-radius:6px;">Complete Your Order</a></p>
            <p>MarketHub Store Team</p>
          `,
        });
        sentCount++;
      } catch (err) {
        console.warn(`Could not send abandoned cart email to ${user.email}:`, err.message);
      }
    }
  }

  return {
    found: abandonedCarts.length,
    emailsDispatched: sentCount,
    abandonedCarts: abandonedCarts.map((c) => ({
      cartId: c._id,
      customerName: c.userId?.name || "Customer",
      customerEmail: c.userId?.email || "Unknown",
      itemCount: c.items?.length || 0,
      lastUpdated: c.updatedAt,
    })),
  };
}

