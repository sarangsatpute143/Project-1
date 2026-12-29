import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import { memoryUsers } from "../data/memoryStore.js";
import { STAFF_ROLES } from "./rbac.js";

async function getUserFromRequest(req) {
  const authHeader = req.headers.authorization || "";

  if (!authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return null;
  }

  try {
    const decodedToken = jwt.verify(token, process.env.JWT_SECRET);
    const userId = String(decodedToken.sub || "");

    // Use MongoDB when connected and ID is a valid ObjectId
    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(userId)) {
      const user = await User.findById(userId).select("-passwordHash");
      if (user) return user;
    }

    // Fallback: look for the user in memory
    return (
      memoryUsers.find(
        (user) => String(user._id) === userId
      ) || null
    );
  } catch {
    // The token is invalid, or the user could not be found
    return null;
  }
}

export async function optionalAuth(req, _res, next) {
  req.user = await getUserFromRequest(req);
  next();
}

export async function requireAuth(req, res, next) {
  req.user = await getUserFromRequest(req);

  if (!req.user) {
    return res.status(401).json({
      message: "Please sign in to continue.",
    });
  }

  next();
}

export async function requireAdmin(req, res, next) {
  req.user = await getUserFromRequest(req);

  if (!req.user) {
    return res.status(401).json({
      message: "Please sign in with the store owner account.",
    });
  }

  if (req.user.role !== "admin" && req.user.role !== "superadmin") {
    return res.status(403).json({
      message: "Store owner permissions are required.",
    });
  }

  next();
}

export async function requireStaff(req, res, next) {
  req.user = await getUserFromRequest(req);

  if (!req.user) {
    return res.status(401).json({
      message: "Please sign in to access the admin dashboard.",
    });
  }

  if (!STAFF_ROLES.includes(req.user.role)) {
    return res.status(403).json({
      message: "Staff or administrator permissions are required.",
    });
  }

  next();
}

// Aliases for modern route conventions
export const protect = requireAuth;
export const adminOnly = requireAdmin;
