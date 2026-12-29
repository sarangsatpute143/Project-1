import dotenv from "dotenv";
dotenv.config();

import http from "node:http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "node:path";
import mongoose from "mongoose";
import swaggerUi from "swagger-ui-express";

import connectDB from "./config/connectDB.js";
import { swaggerSpec } from "./config/swaggerSpec.js";
import { initSocket } from "./services/socketService.js";

// Routes
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import integrationRoutes from "./routes/integrationRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import shippingRoutes from "./routes/shippingRoutes.js";
import walletRoutes from "./routes/walletRoutes.js";
import currencyRoutes from "./routes/currencyRoutes.js";
import warehouseRoutes from "./routes/warehouseRoutes.js";
import returnRoutes from "./routes/returnRoutes.js";
import catalogBatchRoutes from "./routes/catalogBatchRoutes.js";
import subscriptionRoutes from "./routes/subscriptionRoutes.js";
import adminStaffRoutes from "./routes/adminStaffRoutes.js";
import supportRoutes from "./routes/supportRoutes.js";
import { startSubscriptionScheduler } from "./services/subscriptionWorker.js";

// Middlewares & Utilities
import { requestLogger } from "./middleware/logger.js";
import { apiLimiter } from "./middleware/rateLimiter.js";
import { sanitizeInput } from "./middleware/sanitize.js";
import { appCache } from "./utils/cache.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";

// Connect to MongoDB Atlas (with graceful fallback if offline)
connectDB();

const app = express();
const port = process.env.PORT || 5000;
const httpServer = http.createServer(app);

// Security Headers (Phase 1: Security)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false, // Allows Swagger UI to render inline scripts/styles
  })
);

// Structured Request Logging (Phase 4: Observability)
app.use(requestLogger);

// Global CORS Policy
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""));

app.use(
  cors({
    origin: (origin, callback) => {
      // allow requests with no origin (like mobile apps or curl requests)
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes("*")) {
        return callback(null, true);
      }
      if (process.env.NODE_ENV !== "production") {
        return callback(null, true); // Permissive in development
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

// Body Parsers & Input Sanitization (Phase 1: NoSQL Injection Defense)
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(sanitizeInput);

// Static Uploads Folder (Phase 6: Media Storage)
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// General Rate Limiter for API endpoints
app.use("/api", apiLimiter);

// Initialize Real-Time WebSockets (Phase 9: Live Admin & Customer Tracking)
initSocket(httpServer, allowedOrigins);

// Interactive Swagger API Documentation (Phase 8: Documentation)
app.use(
  "/api/docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: "MarketHub API Documentation",
  })
);

// Health Check & Service Discovery
app.get("/", (_req, res) => {
  res.json({
    status: "ok",
    message: "MarketHub API is running",
    documentation: "/api/docs",
    realtime: "Socket.IO enabled",
    endpoints: {
      auth: "/api/auth",
      products: "/api/products",
      orders: "/api/orders",
      cart: "/api/cart",
      wishlist: "/api/wishlist",
      coupons: "/api/coupons",
      shipping: "/api/shipping",
      wallet: "/api/wallet",
      currency: "/api/currency",
      warehouses: "/api/warehouses",
      returns: "/api/returns",
      subscriptions: "/api/subscriptions",
      support: "/api/support",
      admin: "/api/admin",
      analytics: "/api/admin/analytics",
      upload: "/api/admin/upload",
      payments: "/api/payments",
      integrations: "/api/integrations",
    },
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    database: mongoose.connection.readyState === 1 ? "connected" : "in_memory_fallback",
    cache: appCache.getStats(),
    memory: {
      heapUsedMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      rssMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
    },
  });
});

// Mount Routes
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/shipping", shippingRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/currency", currencyRoutes);
app.use("/api/warehouses", warehouseRoutes);
app.use("/api/returns", returnRoutes);
app.use("/api/subscriptions", subscriptionRoutes);
app.use("/api/admin/products", catalogBatchRoutes);
app.use("/api/admin/upload", uploadRoutes);
app.use("/api/admin/analytics", analyticsRoutes);
app.use("/api/admin", adminStaffRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/integrations", integrationRoutes);
app.use("/api/support", supportRoutes);

// Error Handling Middleware
app.use(notFoundHandler);
app.use(errorHandler);

httpServer.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
  console.log(`API Documentation available at http://localhost:${port}/api/docs`);
  console.log(`WebSocket server active on ws://localhost:${port}`);
  startSubscriptionScheduler();
});

// Phase 12: Production Graceful Shutdown Handler
function gracefulShutdown(signal) {
  console.log(`\n[${signal}] Received. Shutting down gracefully...`);

  httpServer.close(async () => {
    console.log("HTTP & WebSocket server closed.");

    try {
      if (mongoose.connection.readyState === 1) {
        await mongoose.connection.close(false);
        console.log("MongoDB connection closed cleanly.");
      }
    } catch (err) {
      console.error("Error closing MongoDB:", err);
    }

    process.exit(0);
  });

  // Force shutdown after 10-second timeout if connections hang
  setTimeout(() => {
    console.error("Graceful shutdown timeout exceeded. Forcefully exiting.");
    process.exit(1);
  }, 10000).unref();
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

export { app, httpServer };
export default app;
