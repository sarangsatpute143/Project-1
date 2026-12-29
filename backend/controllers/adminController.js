import mongoose from "mongoose";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import { memoryProducts, memoryOrders } from "../data/memoryStore.js";

const PRODUCT_FIELDS = [
  "name",
  "category",
  "price",
  "compareAt",
  "rating",
  "reviews",
  "badge",
  "stock",
  "image",
  "description",
  "active",
];

const ORDER_STATUSES = [
  "Pending Payment",
  "Payment Review",
  "Received",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

// Keep only product fields that the admin is allowed to change.
function cleanProduct(input = {}) {
  const productData = {};

  for (const field of PRODUCT_FIELDS) {
    if (input[field] !== undefined) {
      productData[field] = input[field];
    }
  }

  const textFields = [
    "name",
    "category",
    "image",
    "description",
    "badge",
  ];

  for (const field of textFields) {
    if (productData[field] !== undefined) {
      productData[field] = String(productData[field]).trim();
    }
  }

  const numberFields = [
    "price",
    "compareAt",
    "rating",
    "reviews",
    "stock",
  ];

  for (const field of numberFields) {
    if (productData[field] !== undefined) {
      productData[field] = Number(productData[field]);
    }
  }

  return productData;
}

function isValidProduct(product) {
  const hasRequiredText =
    product.name && product.category && product.image;

  const priceIsValid =
    Number.isFinite(Number(product.price)) &&
    Number(product.price) >= 0;

  const stockIsValid =
    Number.isInteger(Number(product.stock)) &&
    Number(product.stock) >= 0;

  return Boolean(hasRequiredText && priceIsValid && stockIsValid);
}

export async function getSummary(_req, res, next) {
  try {
    if (isDatabaseConnected()) {
      const [
        productCount,
        orderCount,
        revenueResults,
        latestOrders,
      ] = await Promise.all([
        Product.countDocuments({ active: true }),
        Order.countDocuments(),
        Order.aggregate([
          {
            $group: {
              _id: null,
              total: { $sum: "$total" },
            },
          },
        ]),
        Order.find().sort({ createdAt: -1 }).limit(40).lean(),
      ]);

      const revenue = revenueResults[0]?.total || 0;

      return res.json({
        stats: {
          products: productCount,
          orders: orderCount,
          revenue,
        },
        orders: latestOrders,
      });
    }

    const activeProductCount = memoryProducts.filter(
      (product) => product.active !== false
    ).length;

    const totalRevenue = memoryOrders.reduce(
      (sum, order) => sum + Number(order.total || 0),
      0
    );

    return res.json({
      stats: {
        products: activeProductCount,
        orders: memoryOrders.length,
        revenue: totalRevenue,
      },
      orders: memoryOrders.slice(0, 40),
    });
  } catch (error) {
    next(error);
  }
}

export async function listAdminOrders(_req, res, next) {
  try {
    let orders;

    if (isDatabaseConnected()) {
      orders = await Order.find()
        .sort({ createdAt: -1 })
        .lean();
    } else {
      orders = [...memoryOrders];
    }

    return res.json({ orders });
  } catch (error) {
    next(error);
  }
}

export async function updateOrderStatus(req, res, next) {
  try {
    const newStatus = req.body?.status;

    if (!ORDER_STATUSES.includes(newStatus)) {
      return res.status(400).json({
        message: "Unsupported order status.",
      });
    }

    if (isDatabaseConnected()) {
      const order = await Order.findByIdAndUpdate(
        req.params.id,
        { status: newStatus },
        { new: true }
      );

      if (!order) {
        return res.status(404).json({
          message: "Order not found.",
        });
      }

      return res.json({ order });
    }

    const order = memoryOrders.find(
      (item) => String(item._id) === String(req.params.id)
    );

    if (!order) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    order.status = newStatus;
    return res.json({ order });
  } catch (error) {
    next(error);
  }
}

export async function createProduct(req, res, next) {
  try {
    const productData = cleanProduct(req.body);

    if (!isValidProduct(productData)) {
      return res.status(400).json({
        message:
          "Name, category, image URL, valid price and non-negative stock are required.",
      });
    }

    if (isDatabaseConnected()) {
      const product = await Product.create(productData);
      return res.status(201).json({ product });
    }

    const product = {
      ...productData,
      _id: `pnew${Date.now()}`,
      active: true,
      createdAt: new Date().toISOString(),
    };

    memoryProducts.unshift(product);
    return res.status(201).json({ product });
  } catch (error) {
    next(error);
  }
}

export async function updateProduct(req, res, next) {
  try {
    const productData = cleanProduct(req.body);

    if (
      productData.price !== undefined &&
      (!Number.isFinite(productData.price) || productData.price < 0)
    ) {
      return res.status(400).json({
        message: "Price must be zero or more.",
      });
    }

    if (isDatabaseConnected()) {
      const product = await Product.findByIdAndUpdate(
        req.params.id,
        productData,
        { new: true, runValidators: true }
      );

      if (!product) {
        return res.status(404).json({
          message: "Product not found.",
        });
      }

      return res.json({ product });
    }

    const productIndex = memoryProducts.findIndex(
      (item) => String(item._id) === String(req.params.id)
    );

    if (productIndex === -1) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    memoryProducts[productIndex] = {
      ...memoryProducts[productIndex],
      ...productData,
    };

    return res.json({
      product: memoryProducts[productIndex],
    });
  } catch (error) {
    next(error);
  }
}

export async function removeProduct(req, res, next) {
  try {
    if (isDatabaseConnected()) {
      const product = await Product.findByIdAndUpdate(
        req.params.id,
        { active: false },
        { new: true }
      );

      if (!product) {
        return res.status(404).json({
          message: "Product not found.",
        });
      }
    } else {
      const product = memoryProducts.find(
        (item) => String(item._id) === String(req.params.id)
      );

      if (!product) {
        return res.status(404).json({
          message: "Product not found.",
        });
      }

      product.active = false;
    }

    return res.json({
      message: "Product removed from the storefront.",
    });
  } catch (error) {
    next(error);
  }
}