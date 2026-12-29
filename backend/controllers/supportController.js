import mongoose from "mongoose";
import SupportMessage from "../models/SupportMessage.js";
import NewsletterSubscriber from "../models/NewsletterSubscriber.js";
import {
  memoryNewsletterSubscribers,
  memorySupportMessages,
} from "../data/memoryStore.js";

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Persists a customer inquiry submitted from the Contact Us page.
 */
export async function submitContactMessage(req, res, next) {
  try {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const message = String(req.body?.message || "").trim();

    if (name.length < 2 || !EMAIL_PATTERN.test(email) || message.length < 5) {
      return res.status(400).json({
        message: "Please provide your name, a valid email, and a message (5+ chars).",
      });
    }

    let inquiry;
    if (isDatabaseConnected()) {
      inquiry = await SupportMessage.create({ name, email, message });
    } else {
      inquiry = {
        _id: `msg_${Date.now()}`,
        name,
        email,
        message,
        status: "open",
        createdAt: new Date().toISOString(),
      };
      memorySupportMessages.unshift(inquiry);
    }

    return res.status(201).json({
      message: "Thank you! Your message has been received.",
      inquiry,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Subscribes an email address to the store newsletter cleanly (idempotent).
 */
export async function subscribeNewsletter(req, res, next) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();

    if (!EMAIL_PATTERN.test(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    if (isDatabaseConnected()) {
      await NewsletterSubscriber.findOneAndUpdate(
        { email },
        { $set: { email, active: true } },
        { upsert: true, new: true }
      );
    } else {
      const existing = memoryNewsletterSubscribers.find(
        (entry) => entry.email === email
      );
      if (existing) {
        existing.active = true;
      } else {
        memoryNewsletterSubscribers.push({
          _id: `sub_${Date.now()}`,
          email,
          active: true,
          createdAt: new Date().toISOString(),
        });
      }
    }

    return res.status(201).json({
      subscribed: true,
      message: "Thank you for subscribing!",
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Admin / Support lists paginated customer contact inquiries
 * GET /api/support/admin/messages
 */
export async function listSupportMessages(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query?.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query?.limit) || 10));
    const status = String(req.query?.status || "").trim().toLowerCase();
    const skip = (page - 1) * limit;

    if (isDatabaseConnected()) {
      const filter = status && ["open", "resolved"].includes(status) ? { status } : {};
      const [total, messages] = await Promise.all([
        SupportMessage.countDocuments(filter),
        SupportMessage.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
      ]);

      return res.json({
        messages,
        total,
        page,
        pages: Math.ceil(total / limit) || 1,
        limit,
      });
    }

    const filtered =
      status && ["open", "resolved"].includes(status)
        ? memorySupportMessages.filter((item) => item.status === status)
        : memorySupportMessages;

    return res.json({
      messages: filtered.slice(skip, skip + limit),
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
 * Admin / Support updates inquiry status (open <-> resolved)
 * PATCH /api/support/admin/messages/:id
 */
export async function updateSupportMessageStatus(req, res, next) {
  try {
    const { id } = req.params;
    const status = String(req.body?.status || "").trim().toLowerCase();

    if (!["open", "resolved"].includes(status)) {
      return res.status(400).json({
        message: "Status must be 'open' or 'resolved'.",
      });
    }

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(String(id))) {
      const inquiry = await SupportMessage.findByIdAndUpdate(
        id,
        { $set: { status } },
        { new: true }
      ).lean();

      if (!inquiry) {
        return res.status(404).json({ message: "Support inquiry not found." });
      }
      return res.json({ message: `Inquiry marked as ${status}.`, inquiry });
    }

    const inquiry = memorySupportMessages.find(
      (item) => String(item._id) === String(id)
    );
    if (!inquiry) {
      return res.status(404).json({ message: "Support inquiry not found." });
    }

    inquiry.status = status;
    inquiry.updatedAt = new Date().toISOString();
    return res.json({ message: `Inquiry marked as ${status}.`, inquiry });
  } catch (error) {
    next(error);
  }
}

/**
 * Admin / Support lists paginated active newsletter subscribers
 * GET /api/support/admin/subscribers
 */
export async function listNewsletterSubscribers(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query?.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query?.limit) || 20));
    const skip = (page - 1) * limit;

    if (isDatabaseConnected()) {
      const filter = { active: true };
      const [total, subscribers] = await Promise.all([
        NewsletterSubscriber.countDocuments(filter),
        NewsletterSubscriber.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
      ]);

      return res.json({
        subscribers,
        total,
        page,
        pages: Math.ceil(total / limit) || 1,
        limit,
      });
    }

    const activeSubscribers = memoryNewsletterSubscribers.filter(
      (entry) => entry.active !== false
    );
    return res.json({
      subscribers: activeSubscribers.slice(skip, skip + limit),
      total: activeSubscribers.length,
      page,
      pages: Math.ceil(activeSubscribers.length / limit) || 1,
      limit,
    });
  } catch (error) {
    next(error);
  }
}
