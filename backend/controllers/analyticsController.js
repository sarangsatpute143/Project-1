import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { memoryOrders, memoryProducts } from "../data/memoryStore.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Period-based revenue aggregation (7d, 30d, 1y)
 */
export async function getRevenueAnalytics(req, res, next) {
  try {
    const period = String(req.query.period || "30d").toLowerCase();
    let days = 30;
    if (period === "7d") days = 7;
    else if (period === "1y") days = 365;

    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    if (isDatabaseConnected()) {
      const dailyStats = await Order.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate },
            status: { $ne: "Cancelled" },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            revenue: { $sum: "$total" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]);

      const totalRevenue = dailyStats.reduce((sum, day) => sum + day.revenue, 0);
      const totalOrders = dailyStats.reduce((sum, day) => sum + day.orders, 0);
      const averageOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

      return res.json({
        period,
        days,
        summary: {
          totalRevenue,
          totalOrders,
          averageOrderValue,
        },
        chartData: dailyStats.map((item) => ({
          date: item._id,
          revenue: item.revenue,
          orders: item.orders,
        })),
      });
    }

    // In-memory fallback
    const filtered = memoryOrders.filter(
      (o) => new Date(o.createdAt) >= startDate && o.status !== "Cancelled"
    );
    const totalRevenue = filtered.reduce((sum, o) => sum + (o.total || 0), 0);
    const totalOrders = filtered.length;
    const averageOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

    return res.json({
      period,
      days,
      summary: {
        totalRevenue,
        totalOrders,
        averageOrderValue,
      },
      chartData: [],
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Top 10 best-selling products by quantity and revenue
 */
export async function getTopProducts(_req, res, next) {
  try {
    if (isDatabaseConnected()) {
      const topProducts = await Order.aggregate([
        { $match: { status: { $ne: "Cancelled" } } },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.productId",
            name: { $first: "$items.name" },
            soldQuantity: { $sum: "$items.quantity" },
            totalRevenue: {
              $sum: { $multiply: ["$items.price", "$items.quantity"] },
            },
          },
        },
        { $sort: { totalRevenue: -1 } },
        { $limit: 10 },
      ]);

      return res.json({ topProducts });
    }

    return res.json({ topProducts: [] });
  } catch (error) {
    next(error);
  }
}

/**
 * Products with stock below threshold (alerts)
 */
export async function getLowStockAlerts(req, res, next) {
  try {
    const threshold = Math.max(1, parseInt(req.query.threshold) || 5);

    if (isDatabaseConnected()) {
      const lowStockProducts = await Product.find({
        active: true,
        stock: { $lte: threshold },
      })
        .select("name category stock price image")
        .sort({ stock: 1 })
        .lean();

      return res.json({
        threshold,
        count: lowStockProducts.length,
        products: lowStockProducts,
      });
    }

    const lowStock = memoryProducts.filter(
      (p) => p.active !== false && p.stock <= threshold
    );
    return res.json({
      threshold,
      count: lowStock.length,
      products: lowStock,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Export orders as downloadable CSV
 */
export async function exportOrdersCsv(_req, res, next) {
  try {
    let orders = [];
    if (isDatabaseConnected()) {
      orders = await Order.find().sort({ createdAt: -1 }).lean();
    } else {
      orders = memoryOrders;
    }

    // CSV header row
    const headers = [
      "Order ID",
      "Date",
      "Customer Name",
      "Email",
      "Phone",
      "City",
      "State",
      "Pincode",
      "Subtotal",
      "Delivery",
      "Discount",
      "Total",
      "Payment Method",
      "Payment Status",
      "Order Status",
      "Carrier",
      "Tracking Number",
    ];

    const escapeCsv = (val) => {
      const str = String(val ?? "");
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = orders.map((o) => [
      escapeCsv(o._id),
      escapeCsv(new Date(o.createdAt).toISOString().split("T")[0]),
      escapeCsv(o.name),
      escapeCsv(o.email),
      escapeCsv(o.phone),
      escapeCsv(o.city),
      escapeCsv(o.state),
      escapeCsv(o.pincode),
      escapeCsv(o.subtotal),
      escapeCsv(o.delivery),
      escapeCsv(o.discount || 0),
      escapeCsv(o.total),
      escapeCsv(o.paymentMethod),
      escapeCsv(o.paymentStatus),
      escapeCsv(o.status),
      escapeCsv(o.carrier || ""),
      escapeCsv(o.trackingNumber || ""),
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="markethub_orders_${Date.now()}.csv"`
    );

    return res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
}

/**
 * Lists abandoned carts and runs automated recovery workflow (Phase 11)
 */
export async function getAbandonedCartsReport(_req, res, next) {
  try {
    const { processAbandonedCarts } = await import("../services/abandonedCartWorker.js");
    const result = await processAbandonedCarts();
    return res.json(result);
  } catch (error) {
    next(error);
  }
}

