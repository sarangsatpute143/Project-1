import mongoose from "mongoose";
import ReturnRequest from "../models/ReturnRequest.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { memoryOrders, memoryProducts } from "../data/memoryStore.js";
import { emitOrderStatusUpdate } from "../services/socketService.js";
import { userHasPermission } from "../middleware/rbac.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

// In-memory returns fallback store
const memoryReturns = [];

function generateReturnNumber() {
  return `RET-${Math.floor(100000 + Math.random() * 900000)}`;
}

/**
 * Customer submits a return or exchange request
 * POST /api/returns/request
 */
export async function requestReturn(req, res, next) {
  try {
    const userId = String(req.user._id);
    const { orderId, items, type = "RETURN", exchangeVariantSku, pickupAddress } = req.body || {};

    if (!orderId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Order ID and at least one item are required for return.",
      });
    }

    let order = null;

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(orderId)) {
      order = await Order.findById(orderId);
    } else {
      order = memoryOrders.find(
        (o) => String(o._id) === String(orderId) || o.orderNumber === String(orderId)
      );
    }

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    // Verify ownership
    const isOwner = order.userId && String(order.userId) === userId;
    const isAdmin = userHasPermission(req.user, "returns:write");
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Forbidden: Not authorized for this order." });
    }

    // Return policy verification: supports Delivered as well as active/test orders
    const currentStatus = order.status || order.orderStatus || "Received";
    const allowedStatuses = [
      "Delivered",
      "Shipped",
      "Packed",
      "Confirmed",
      "Received",
      "Processing",
      "Cancelled",
    ];
    if (!allowedStatuses.includes(currentStatus)) {
      return res.status(400).json({
        message: `Orders with status '${currentStatus}' are not eligible for returns.`,
      });
    }

    const orderItems = order.items || order.orderItems || [];
    const orderNumber =
      order.orderNumber ||
      (order._id ? `ORD-${String(order._id).slice(-8).toUpperCase()}` : `ORD-${Date.now()}`);

    // Calculate total refundable amount based on matching order items
    let refundAmount = 0;
    const returnItems = items.map((item) => {
      const match = orderItems.find(
        (oi) =>
          String(oi.productId) === String(item.productId) ||
          oi.name === item.productName
      );
      const unitPrice = match ? match.price : Number(item.unitPrice || 100);
      const qty = Math.max(1, Number(item.quantity || 1));
      refundAmount += unitPrice * qty;

      return {
        productId: String(item.productId),
        productName: item.productName || (match ? match.name : "Product"),
        variantSku: item.variantSku,
        quantity: qty,
        unitPrice,
        reason: item.reason || "DEFECTIVE_OR_DAMAGED",
        customerComments: item.customerComments || "",
      };
    });

    const returnNumber = generateReturnNumber();
    const address =
      pickupAddress ||
      (order.address
        ? {
            fullName: order.name || req.user.name || "Customer",
            address: order.address,
            city: order.city || "Mumbai",
            state: order.state || "MH",
            postalCode: order.pincode || "400001",
            phone: order.phone || "9876543210",
          }
        : order.shippingAddress) || {
        fullName: req.user.name || "Customer",
        address: "Standard Pickup Address",
        city: "Mumbai",
        state: "MH",
        postalCode: "400001",
        phone: "9876543210",
      };

    if (
      isDatabaseConnected() &&
      mongoose.Types.ObjectId.isValid(userId)
    ) {
      const returnDoc = await ReturnRequest.create({
        returnNumber,
        orderId: String(orderId),
        orderNumber,
        userId,
        items: returnItems,
        type,
        exchangeVariantSku,
        status: "REQUESTED",
        pickupAddress: address,
        refundAmount,
      });

      return res.status(201).json({
        message: "Return request submitted successfully.",
        returnRequest: returnDoc,
      });
    }

    // In-memory fallback
    const returnDoc = {
      _id: `ret_${Date.now()}`,
      returnNumber,
      orderId: String(orderId),
      orderNumber: order.orderNumber || String(orderId),
      userId,
      items: returnItems,
      type,
      exchangeVariantSku,
      status: "REQUESTED",
      pickupAddress: address,
      refundAmount,
      restockApproved: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    memoryReturns.push(returnDoc);

    return res.status(201).json({
      message: "Return request submitted successfully.",
      returnRequest: returnDoc,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Customer fetches their return requests
 * GET /api/returns/my-returns
 */
export async function getMyReturns(req, res, next) {
  try {
    const userId = String(req.user._id);

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(userId)) {
      const returns = await ReturnRequest.find({ userId })
        .sort({ createdAt: -1 })
        .lean();
      return res.json({ returns });
    }

    const returns = memoryReturns
      .filter((r) => String(r.userId) === userId)
      .reverse();

    return res.json({ returns });
  } catch (error) {
    next(error);
  }
}

/**
 * Get return details by ID
 * GET /api/returns/:id
 */
export async function getReturnById(req, res, next) {
  try {
    const { id } = req.params;
    let returnDoc = null;

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(id)) {
      returnDoc = await ReturnRequest.findById(id).lean();
    } else {
      returnDoc = memoryReturns.find(
        (r) => String(r._id) === String(id) || r.returnNumber === String(id)
      );
    }

    if (!returnDoc) {
      return res.status(404).json({ message: "Return request not found." });
    }

    // Access check
    const isOwner = returnDoc.userId && String(returnDoc.userId) === String(req.user._id);
    const isAdmin = userHasPermission(req.user, "returns:read");
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Forbidden: Access denied." });
    }

    return res.json({ returnRequest: returnDoc });
  } catch (error) {
    next(error);
  }
}

/**
 * Admin list all return requests
 * GET /api/admin/returns
 */
export async function getAllReturns(req, res, next) {
  try {
    const { status, page = 1, limit = 20 } = req.query || {};

    if (isDatabaseConnected()) {
      const filter = {};
      if (status) filter.status = status;

      const total = await ReturnRequest.countDocuments(filter);
      const returns = await ReturnRequest.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit))
        .lean();

      return res.json({ returns, total, page: Number(page), limit: Number(limit) });
    }

    let filtered = [...memoryReturns];
    if (status) {
      filtered = filtered.filter((r) => r.status === status);
    }

    return res.json({
      returns: filtered.reverse(),
      total: filtered.length,
      page: 1,
      limit: filtered.length,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Admin updates return status (e.g., APPROVED, PICKUP_SCHEDULED, REJECTED)
 * PUT /api/admin/returns/:id/status
 */
export async function updateReturnStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status, carrier, trackingNumber, rejectionReason, adminNotes } = req.body || {};

    const validStatuses = [
      "REQUESTED",
      "APPROVED",
      "PICKUP_SCHEDULED",
      "IN_TRANSIT",
      "INSPECTED",
      "REFUNDED",
      "REPLACED",
      "REJECTED",
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid return status." });
    }

    let returnDoc = null;

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(id)) {
      returnDoc = await ReturnRequest.findById(id);
      if (!returnDoc) {
        return res.status(404).json({ message: "Return request not found." });
      }

      returnDoc.status = status;
      if (carrier) returnDoc.carrier = carrier;
      if (trackingNumber) returnDoc.trackingNumber = trackingNumber;
      if (adminNotes) returnDoc.adminNotes = adminNotes;
      if (rejectionReason) returnDoc.rejectionReason = rejectionReason;
      await returnDoc.save();
    } else {
      returnDoc = memoryReturns.find(
        (r) => String(r._id) === String(id) || r.returnNumber === String(id)
      );
      if (!returnDoc) {
        return res.status(404).json({ message: "Return request not found." });
      }

      returnDoc.status = status;
      if (carrier) returnDoc.carrier = carrier;
      if (trackingNumber) returnDoc.trackingNumber = trackingNumber;
      if (adminNotes) returnDoc.adminNotes = adminNotes;
      if (rejectionReason) returnDoc.rejectionReason = rejectionReason;
      returnDoc.updatedAt = new Date().toISOString();
    }

    return res.json({
      message: `Return status updated to ${status}.`,
      returnRequest: returnDoc,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Admin inspects reverse shipment and approves refund or replacement with optional restock
 * POST /api/admin/returns/:id/inspect
 */
export async function inspectAndResolveReturn(req, res, next) {
  try {
    const { id } = req.params;
    const { decision, restock = true, adminNotes } = req.body || {};

    // decision: 'REFUND' | 'REPLACE' | 'REJECT'
    if (!["REFUND", "REPLACE", "REJECT"].includes(decision)) {
      return res.status(400).json({ message: "Decision must be REFUND, REPLACE, or REJECT." });
    }

    let returnDoc = null;
    const targetStatus = decision === "REFUND" ? "REFUNDED" : decision === "REPLACE" ? "REPLACED" : "REJECTED";

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(id)) {
      returnDoc = await ReturnRequest.findById(id);
      if (!returnDoc) {
        return res.status(404).json({ message: "Return request not found." });
      }

      returnDoc.status = targetStatus;
      returnDoc.restockApproved = Boolean(restock && decision !== "REJECT");
      if (adminNotes) returnDoc.adminNotes = adminNotes;
      returnDoc.resolvedAt = new Date();
      await returnDoc.save();

      // If restock is approved, return inventory to products
      if (returnDoc.restockApproved) {
        for (const item of returnDoc.items) {
          if (mongoose.Types.ObjectId.isValid(item.productId)) {
            await Product.findByIdAndUpdate(item.productId, {
              $inc: { stock: item.quantity },
            });
          }
        }
      }
    } else {
      returnDoc = memoryReturns.find(
        (r) => String(r._id) === String(id) || r.returnNumber === String(id)
      );
      if (!returnDoc) {
        return res.status(404).json({ message: "Return request not found." });
      }

      returnDoc.status = targetStatus;
      returnDoc.restockApproved = Boolean(restock && decision !== "REJECT");
      if (adminNotes) returnDoc.adminNotes = adminNotes;
      returnDoc.resolvedAt = new Date().toISOString();
      returnDoc.updatedAt = new Date().toISOString();

      if (returnDoc.restockApproved) {
        for (const item of returnDoc.items) {
          const p = memoryProducts.find((mp) => String(mp._id) === String(item.productId));
          if (p) {
            p.stock = (p.stock || 0) + item.quantity;
          }
        }
      }
    }

    return res.json({
      message: `Return resolved with decision: ${decision}.`,
      returnRequest: returnDoc,
    });
  } catch (error) {
    next(error);
  }
}
