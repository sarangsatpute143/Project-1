import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { Server as SocketIOServer } from "socket.io";
import User from "../models/User.js";
import { memoryUsers } from "../data/memoryStore.js";
import { STAFF_ROLES, userHasPermission } from "../middleware/rbac.js";
import { getOrderById } from "./orderService.js";

let ioInstance = null;

async function resolveSocketUser(socket) {
  const authHeader = socket.handshake.headers?.authorization || "";
  const rawToken =
    socket.handshake.auth?.token ||
    (authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "");

  if (!rawToken || !process.env.JWT_SECRET) {
    return null;
  }

  try {
    const decoded = jwt.verify(String(rawToken), process.env.JWT_SECRET);
    const userId = String(decoded.sub || "");
    if (!userId) return null;

    if (
      mongoose.connection.readyState === 1 &&
      mongoose.Types.ObjectId.isValid(userId)
    ) {
      const dbUser = await User.findById(userId).select("-passwordHash").lean();
      if (dbUser) return dbUser;
    }

    return memoryUsers.find((u) => String(u._id) === userId) || null;
  } catch {
    return null;
  }
}

/**
 * Initializes Socket.IO server attached to Node HTTP server with JWT room authorization.
 */
export function initSocket(httpServer, allowedOrigins = ["http://localhost:5173"]) {
  ioInstance = new SocketIOServer(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes("*")) {
          return callback(null, true);
        }
        return callback(null, true); // Dev permissive
      },
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    socket.data.user = await resolveSocketUser(socket);
    next();
  });

  ioInstance.on("connection", (socket) => {
    // Admin room registration for real-time order dashboard & alerts
    socket.on("join:admin", () => {
      const user = socket.data.user;
      if (!user || !STAFF_ROLES.includes(user.role)) {
        socket.emit("error:auth", {
          message: "Staff authentication required for admin live updates.",
        });
        return;
      }
      socket.join("admins");
      socket.emit("connected:admin", { message: "Subscribed to live admin stream." });
    });

    // Customer room registration for live order status tracking
    socket.on("track:order", async (orderId) => {
      if (!orderId) return;
      const cleanOrderId = String(orderId).trim();

      try {
        const order = await getOrderById(cleanOrderId);
        if (order && order.userId) {
          const user = socket.data.user;
          const isOwner = user && String(order.userId) === String(user._id);
          const isStaff = user && userHasPermission(user, "orders:read");
          if (!isOwner && !isStaff) {
            socket.emit("error:auth", {
              message: "Sign in to receive live updates for this order.",
            });
            return;
          }
        }
      } catch {
        return;
      }

      socket.join(`order:${cleanOrderId}`);
      socket.emit("tracking:started", {
        orderId: cleanOrderId,
        message: "Listening for live order updates.",
      });
    });

    socket.on("disconnect", () => {
      // Automatic room cleanup
    });
  });

  return ioInstance;
}

/**
 * Access the active Socket.IO server instance
 */
export function getIO() {
  return ioInstance;
}

/**
 * Broadcast new order event to store administrators in real time
 */
export function emitNewOrder(order) {
  if (ioInstance) {
    ioInstance.to("admins").emit("order:created", {
      orderId: order._id,
      customerName: order.name,
      total: order.total,
      paymentMethod: order.paymentMethod,
      timestamp: new Date().toISOString(),
    });
  }
}

/**
 * Broadcast status transition to customer tracking screen and admin dashboard
 */
export function emitOrderStatusUpdate(orderId, update) {
  if (ioInstance) {
    const payload = {
      orderId: String(orderId),
      status: update.status,
      carrier: update.carrier || "",
      trackingNumber: update.trackingNumber || "",
      trackingUrl: update.trackingUrl || "",
      updatedAt: new Date().toISOString(),
      note: update.statusHistory?.slice(-1)[0]?.note || "",
    };

    // Push to customer tracking page
    ioInstance.to(`order:${String(orderId)}`).emit("order:status_changed", payload);
    // Push to admin dashboard
    ioInstance.to("admins").emit("admin:order_updated", payload);
  }
}

/**
 * Broadcast inventory alert to store administrators
 */
export function emitStockAlert(product) {
  if (ioInstance) {
    ioInstance.to("admins").emit("inventory:low_stock", {
      productId: product._id,
      name: product.name,
      stock: product.stock,
      timestamp: new Date().toISOString(),
    });
  }
}
