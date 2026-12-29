import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { OAuth2Client } from "google-auth-library";
import User from "../models/User.js";
import { memoryUsers } from "../data/memoryStore.js";
import { sendPasswordResetEmail } from "../services/emailService.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

// Send only these user details to the browser.
function createSafeUser(user) {
  if (!user) return null;
  return {
    _id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role || "customer",
    phone: user.phone || "",
    permissions: Array.isArray(user.permissions) ? user.permissions : [],
    addresses: Array.isArray(user.addresses)
      ? user.addresses.map((addr) => ({
          _id: String(addr._id),
          label: addr.label || "Home",
          fullName: addr.fullName || "",
          phone: addr.phone || "",
          address: addr.address || "",
          city: addr.city || "",
          state: addr.state || "",
          pincode: addr.pincode || "",
          isDefault: Boolean(addr.isDefault),
        }))
      : [],
  };
}

// Create a login token that lasts for seven days.
function createToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role || "customer",
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function getGoogleClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId) {
    return null;
  }

  return new OAuth2Client(clientId);
}

async function findUserByEmail(email) {
  if (isDatabaseConnected()) {
    const user = await User.findOne({ email });
    if (user) return user;
  }

  return memoryUsers.find((user) => user.email === email);
}

async function createUser(userData) {
  if (isDatabaseConnected()) {
    return User.create(userData);
  }

  const user = {
    ...userData,
    _id: `u${Date.now()}${Math.floor(Math.random() * 1000)}`,
    createdAt: new Date().toISOString(),
  };

  memoryUsers.push(user);
  return user;
}

export async function register(req, res, next) {
  try {
    const body = req.body || {};
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    const nameIsValid = name.length >= 2;
    const emailIsValid = /^\S+@\S+\.\S+$/.test(email);
    const passwordIsValid = password.length >= 8;

    if (!nameIsValid || !emailIsValid || !passwordIsValid) {
      return res.status(400).json({
        message: "Enter a valid name, email and password (8+ characters).",
      });
    }

    const existingUser = await findUserByEmail(email);

    if (existingUser) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const phone = String(body.phone || "").trim();

    const user = await createUser({
      name,
      email,
      passwordHash,
      role: "customer",
      phone,
    });

    return res.status(201).json({
      token: createToken(user),
      user: createSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const body = req.body || {};
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    let user = await findUserByEmail(email);

    // If logging in with the configured store admin credentials from .env
    if (
      process.env.ADMIN_EMAIL &&
      email === process.env.ADMIN_EMAIL.toLowerCase() &&
      process.env.ADMIN_PASSWORD &&
      password === process.env.ADMIN_PASSWORD
    ) {
      if (!user) {
        const passwordHash = await bcrypt.hash(password, 12);
        user = await createUser({
          name: process.env.ADMIN_NAME || "MarketHub Admin",
          email,
          passwordHash,
          role: "admin",
        });
      } else if (user.role !== "admin") {
        user.role = "admin";
        if (isDatabaseConnected() && typeof user.save === "function") {
          await user.save();
        }
      }

      return res.json({
        token: createToken(user),
        user: createSafeUser(user),
      });
    }

    if (
      !user ||
      !user.passwordHash ||
      !(await bcrypt.compare(password, user.passwordHash))
    ) {
      return res.status(401).json({
        message: "Email or password is incorrect.",
      });
    }

    return res.json({
      token: createToken(user),
      user: createSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

export async function googleLogin(req, res, next) {
  try {
    const credential = String(req.body?.credential || "");
    const googleClient = getGoogleClient();

    if (!googleClient || !credential) {
      return res.status(503).json({
        message: "Google sign-in is not configured yet.",
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const googleAccount = ticket.getPayload();

    if (!googleAccount?.email || !googleAccount.email_verified) {
      return res.status(401).json({
        message: "Google account email is not verified.",
      });
    }

    const email = googleAccount.email.toLowerCase();
    let user = await findUserByEmail(email);

    if (!user) {
      const name = googleAccount.name || email.split("@")[0];

      user = await createUser({
        name,
        email,
        googleId: googleAccount.sub,
        passwordHash: "",
        role: "customer",
      });
    }

    return res.json({
      token: createToken(user),
      user: createSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

export function currentUser(req, res) {
  return res.json({
    user: createSafeUser(req.user),
  });
}

export async function updateProfile(req, res, next) {
  try {
    const { name, phone } = req.body || {};
    const userId = req.user._id;

    let updatedUser;
    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(String(userId))) {
      updatedUser = await User.findByIdAndUpdate(
        userId,
        {
          $set: {
            ...(name && { name: String(name).trim() }),
            ...(phone && { phone: String(phone).trim() }),
          },
        },
        { new: true }
      );
    } else {
      const user = memoryUsers.find((u) => String(u._id) === String(userId));
      if (user) {
        if (name) user.name = String(name).trim();
        if (phone) user.phone = String(phone).trim();
        updatedUser = user;
      }
    }

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found." });
    }

    return res.json({
      message: "Profile updated successfully.",
      user: createSafeUser(updatedUser),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Initiates password reset by issuing a 1-hour secure token
 */
export async function forgotPassword(req, res, next) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ message: "Please enter your email address." });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      // Don't leak user existence
      return res.json({
        message: "If an account exists with that email, a password reset link has been sent.",
      });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 3600000); // 1 hour

    if (isDatabaseConnected() && typeof user.save === "function") {
      user.resetPasswordToken = hashedToken;
      user.resetPasswordExpires = expiresAt;
      await user.save();
    } else {
      user.resetPasswordToken = hashedToken;
      user.resetPasswordExpires = expiresAt;
    }

    const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173")
      .split(",")[0]
      .trim()
      .replace(/\/$/, "");
    const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;

    try {
      await sendPasswordResetEmail(user.email, resetUrl);
    } catch (err) {
      console.warn("Password reset email delivery skipped:", err.message);
    }

    return res.json({
      message: "If an account exists with that email, a password reset link has been sent.",
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Validates reset token and sets new password
 */
export async function resetPassword(req, res, next) {
  try {
    const { token, newPassword } = req.body || {};
    if (!token || !newPassword) {
      return res.status(400).json({ message: "Token and new password are required." });
    }

    if (String(newPassword).length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters long." });
    }

    const hashedToken = crypto.createHash("sha256").update(String(token)).digest("hex");

    let user;
    if (isDatabaseConnected()) {
      user = await User.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpires: { $gt: new Date() },
      });
    } else {
      user = memoryUsers.find(
        (u) =>
          u.resetPasswordToken === hashedToken &&
          new Date(u.resetPasswordExpires) > new Date()
      );
    }

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired password reset link." });
    }

    const passwordHash = await bcrypt.hash(String(newPassword), 12);
    user.passwordHash = passwordHash;
    user.resetPasswordToken = "";
    user.resetPasswordExpires = null;

    if (isDatabaseConnected() && typeof user.save === "function") {
      await user.save();
    }

    return res.json({ message: "Your password has been reset successfully. You can now sign in." });
  } catch (error) {
    next(error);
  }
}

async function resolveMutableUser(userId) {
  if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(String(userId))) {
    const dbUser = await User.findById(userId);
    if (dbUser) return dbUser;
  }
  return memoryUsers.find((u) => String(u._id) === String(userId)) || null;
}

function normalizeAddressInput(body = {}) {
  return {
    label: String(body.label || "Home").trim() || "Home",
    fullName: String(body.fullName || "").trim(),
    phone: String(body.phone || "").trim(),
    address: String(body.address || "").trim(),
    city: String(body.city || "").trim(),
    state: String(body.state || "").trim(),
    pincode: String(body.pincode || "").trim(),
    isDefault: Boolean(body.isDefault),
  };
}

function isAddressValid(addr) {
  return (
    addr.fullName.length >= 2 &&
    addr.phone.length >= 6 &&
    addr.address.length >= 3 &&
    addr.city.length >= 2 &&
    addr.state.length >= 2 &&
    /^\d{6}$/.test(addr.pincode)
  );
}

/**
 * Adds a saved delivery address to the authenticated user's address book.
 */
export async function addSavedAddress(req, res, next) {
  try {
    const user = await resolveMutableUser(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found." });

    const addr = normalizeAddressInput(req.body);
    if (!isAddressValid(addr)) {
      return res.status(400).json({
        message: "Complete all address fields with a valid 6-digit pincode.",
      });
    }

    if (!Array.isArray(user.addresses)) user.addresses = [];
    if (user.addresses.length === 0) addr.isDefault = true;
    if (addr.isDefault) {
      user.addresses.forEach((existing) => {
        existing.isDefault = false;
      });
    }

    const entry = {
      ...addr,
      ...(typeof user.save !== "function" && { _id: `addr_${Date.now()}` }),
    };
    user.addresses.push(entry);

    if (isDatabaseConnected() && typeof user.save === "function") {
      await user.save();
    }

    return res.status(201).json({
      message: "Address saved.",
      user: createSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Updates a saved delivery address (or promotes it to default).
 */
export async function updateSavedAddress(req, res, next) {
  try {
    const user = await resolveMutableUser(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found." });

    const addressId = String(req.params.addressId || "");
    const list = Array.isArray(user.addresses) ? user.addresses : [];
    const target = list.find((item) => String(item._id) === addressId);
    if (!target) {
      return res.status(404).json({ message: "Saved address not found." });
    }

    const updates = normalizeAddressInput({
      label: req.body?.label ?? target.label,
      fullName: req.body?.fullName ?? target.fullName,
      phone: req.body?.phone ?? target.phone,
      address: req.body?.address ?? target.address,
      city: req.body?.city ?? target.city,
      state: req.body?.state ?? target.state,
      pincode: req.body?.pincode ?? target.pincode,
      isDefault: req.body?.isDefault ?? target.isDefault,
    });

    if (!isAddressValid(updates)) {
      return res.status(400).json({
        message: "Complete all address fields with a valid 6-digit pincode.",
      });
    }

    if (updates.isDefault) {
      list.forEach((existing) => {
        existing.isDefault = false;
      });
    }
    Object.assign(target, updates);

    if (isDatabaseConnected() && typeof user.save === "function") {
      await user.save();
    }

    return res.json({
      message: "Saved address updated.",
      user: createSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Deletes a saved delivery address from the user's address book.
 */
export async function deleteSavedAddress(req, res, next) {
  try {
    const user = await resolveMutableUser(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found." });

    const addressId = String(req.params.addressId || "");
    const list = Array.isArray(user.addresses) ? user.addresses : [];
    const filtered = list.filter((item) => String(item._id) !== addressId);

    if (filtered.length === list.length) {
      return res.status(404).json({ message: "Saved address not found." });
    }

    if (filtered.length > 0 && !filtered.some((item) => item.isDefault)) {
      filtered[0].isDefault = true;
    }

    user.addresses = filtered;
    if (isDatabaseConnected() && typeof user.save === "function") {
      await user.save();
    }

    return res.json({
      message: "Address removed.",
      user: createSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Allows signed-in users to change (or set) their account password.
 */
export async function changePassword(req, res, next) {
  try {
    const { currentPassword = "", newPassword = "" } = req.body || {};
    if (String(newPassword).length < 8) {
      return res.status(400).json({
        message: "New password must be at least 8 characters long.",
      });
    }

    const user = await resolveMutableUser(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found." });

    if (user.passwordHash) {
      const matches = await bcrypt.compare(
        String(currentPassword),
        user.passwordHash
      );
      if (!matches) {
        return res.status(400).json({
          message: "Current password is incorrect.",
        });
      }
    }

    user.passwordHash = await bcrypt.hash(String(newPassword), 12);
    if (isDatabaseConnected() && typeof user.save === "function") {
      await user.save();
    }

    return res.json({ message: "Password updated successfully." });
  } catch (error) {
    next(error);
  }
}
