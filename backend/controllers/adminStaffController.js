import mongoose from "mongoose";
import User from "../models/User.js";
import AdminAuditLog from "../models/AdminAuditLog.js";
import { memoryUsers } from "../data/memoryStore.js";
import { recordAuditLog, memoryAuditLogs } from "../utils/auditLogger.js";
import { ROLE_PERMISSIONS } from "../middleware/rbac.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

const SENSITIVE_USER_PROJECTION =
  "-password -passwordHash -resetPasswordToken -resetPasswordExpires";

function sanitizeStaffUser(user) {
  if (!user) return user;
  const plain = typeof user.toObject === "function" ? user.toObject() : { ...user };
  delete plain.password;
  delete plain.passwordHash;
  delete plain.resetPasswordToken;
  delete plain.resetPasswordExpires;
  return plain;
}

/**
 * Superadmin lists all staff members
 * GET /api/admin/staff
 */
export async function listStaff(req, res, next) {
  try {
    const staffRoles = Object.keys(ROLE_PERMISSIONS).filter((r) => r !== "customer");

    if (isDatabaseConnected()) {
      const staff = await User.find({ role: { $in: staffRoles } })
        .select(SENSITIVE_USER_PROJECTION)
        .sort({ createdAt: -1 })
        .lean();
      return res.json({ staff: staff.map(sanitizeStaffUser) });
    }

    const staff = memoryUsers
      .filter((u) => staffRoles.includes(u.role))
      .map(sanitizeStaffUser);

    return res.json({ staff });
  } catch (error) {
    next(error);
  }
}

/**
 * Superadmin updates a staff user's role and granular permissions
 * PUT /api/admin/staff/:id/role
 */
export async function updateStaffRole(req, res, next) {
  try {
    const { id } = req.params;
    const { role, permissions } = req.body || {};

    if (!role || !ROLE_PERMISSIONS[role]) {
      return res.status(400).json({
        message: `Invalid role. Allowed roles: ${Object.keys(ROLE_PERMISSIONS).join(", ")}.`,
      });
    }

    let updatedUser = null;
    let oldRole = null;

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(id)) {
      const user = await User.findById(id);
      if (!user) return res.status(404).json({ message: "Staff user not found." });

      oldRole = user.role;
      user.role = role;
      if (Array.isArray(permissions)) {
        user.permissions = permissions;
      }
      await user.save();
      updatedUser = sanitizeStaffUser(user);
    } else {
      const user = memoryUsers.find((u) => String(u._id) === String(id));
      if (!user) return res.status(404).json({ message: "Staff user not found." });

      oldRole = user.role;
      user.role = role;
      if (Array.isArray(permissions)) {
        user.permissions = permissions;
      }
      updatedUser = sanitizeStaffUser(user);
    }

    // Record audit log
    await recordAuditLog({
      req,
      action: "STAFF_ROLE_CHANGE",
      resource: "User",
      resourceId: id,
      details: { oldRole, newRole: role, updatedBy: req.user.email },
    });

    return res.json({
      message: `Staff user role updated to ${role}.`,
      user: updatedUser,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Superadmin views immutable audit trail
 * GET /api/admin/audit-logs
 */
export async function getAuditLogs(req, res, next) {
  try {
    const { action, resource, search } = req.query || {};
    const page = Math.max(1, parseInt(req.query?.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query?.limit) || 50));
    const skip = (page - 1) * limit;
    const cleanSearch = String(search || "").trim();

    if (isDatabaseConnected()) {
      const filter = {};
      if (action) filter.action = action;
      if (resource) filter.resource = resource;
      if (cleanSearch) {
        const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.$or = [
          { action: { $regex: escaped, $options: "i" } },
          { resource: { $regex: escaped, $options: "i" } },
          { adminEmail: { $regex: escaped, $options: "i" } },
        ];
      }

      const [total, logs] = await Promise.all([
        AdminAuditLog.countDocuments(filter),
        AdminAuditLog.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
      ]);

      return res.json({
        logs,
        total,
        page,
        limit,
      });
    }

    let filtered = [...memoryAuditLogs].reverse();
    if (action) filtered = filtered.filter((l) => l.action === action);
    if (resource) filtered = filtered.filter((l) => l.resource === resource);
    if (cleanSearch) {
      const q = cleanSearch.toLowerCase();
      filtered = filtered.filter(
        (l) =>
          String(l.action || "").toLowerCase().includes(q) ||
          String(l.resource || "").toLowerCase().includes(q) ||
          String(l.adminEmail || "").toLowerCase().includes(q)
      );
    }

    return res.json({
      logs: filtered.slice(skip, skip + limit),
      total: filtered.length,
      page,
      limit,
    });
  } catch (error) {
    next(error);
  }
}

