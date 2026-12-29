import mongoose from "mongoose";
import AdminAuditLog from "../models/AdminAuditLog.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

export const memoryAuditLogs = [];

/**
 * Records an immutable administrative audit ledger entry.
 *
 * @param {Object} params
 * @param {import("express").Request} params.req
 * @param {string} params.action - e.g. 'PRODUCT_BULK_UPDATE', 'STAFF_ROLE_CHANGE'
 * @param {string} params.resource - e.g. 'Product', 'Order', 'User'
 * @param {string} [params.resourceId]
 * @param {Object} [params.details]
 */
export async function recordAuditLog({ req, action, resource, resourceId = "", details = {} }) {
  try {
    const adminId = req?.user?._id || "system";
    const adminEmail = req?.user?.email || "system@local";
    const ip =
      req?.headers?.["x-forwarded-for"] ||
      req?.socket?.remoteAddress ||
      "127.0.0.1";
    const userAgent = req?.headers?.["user-agent"] || "System Process";

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(adminId)) {
      await AdminAuditLog.create({
        adminId,
        adminEmail,
        action,
        resource,
        resourceId: String(resourceId),
        details,
        ip,
        userAgent,
      });
      return;
    }

    // In-memory fallback
    memoryAuditLogs.push({
      _id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      adminId: String(adminId),
      adminEmail,
      action,
      resource,
      resourceId: String(resourceId),
      details,
      ip,
      userAgent,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Failed to record admin audit log:", err.message);
  }
}

