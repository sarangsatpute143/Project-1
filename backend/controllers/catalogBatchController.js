import mongoose from "mongoose";
import Product from "../models/Product.js";
import { memoryProducts } from "../data/memoryStore.js";
import { parseCsv, generateCsv } from "../utils/csvHelper.js";
import { appCache } from "../utils/cache.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Bulk import products from raw CSV text or uploaded file
 * POST /api/admin/products/import-csv
 */
export async function importProductsCsv(req, res, next) {
  try {
    let csvData = req.body?.csvData;

    // Support multer file upload
    if (req.file && req.file.buffer) {
      csvData = req.file.buffer.toString("utf8");
    }

    if (!csvData || typeof csvData !== "string") {
      return res.status(400).json({
        message: "No CSV content provided. Send 'csvData' in JSON or upload a CSV file.",
      });
    }

    const rows = parseCsv(csvData);
    if (rows.length === 0) {
      return res.status(400).json({
        message: "Empty or invalid CSV. Ensure headers and at least one data row exist.",
      });
    }

    const successfulRows = [];
    const failedRows = [];

    for (let index = 0; index < rows.length; index++) {
      const row = rows[index];
      const rowNum = index + 2; // accounting for 1-based index + header row

      const name = String(row.name || "").trim();
      const category = String(row.category || "").trim();
      const price = Number(row.price);
      const stock = Number(row.stock !== undefined ? row.stock : 10);
      const sku = String(row.sku || `SKU-${Date.now()}-${index}`).trim().toUpperCase();
      const description = String(row.description || `Bulk imported ${name}`).trim();
      const image = String(row.image || "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500").trim();

      if (!name) {
        failedRows.push({ row: rowNum, error: "Missing required 'name' field." });
        continue;
      }
      if (!category) {
        failedRows.push({ row: rowNum, error: "Missing required 'category' field." });
        continue;
      }
      if (!Number.isFinite(price) || price <= 0) {
        failedRows.push({ row: rowNum, error: "Price must be a positive number." });
        continue;
      }

      successfulRows.push({
        name,
        category,
        price,
        stock: Math.max(0, Number.isFinite(stock) ? stock : 0),
        sku,
        description,
        image,
        active: true,
      });
    }

    if (successfulRows.length > 0) {
      if (isDatabaseConnected()) {
        await Product.insertMany(successfulRows, { ordered: false }).catch(() => {
          // ignore potential duplicate key errors on individual rows
        });
      } else {
        successfulRows.forEach((p, idx) => {
          memoryProducts.push({
            _id: `p_bulk_${Date.now()}_${idx}`,
            ...p,
            rating: 4.5,
            reviews: 0,
          });
        });
      }

      // Purge products cache
      appCache.delPrefix("products:");
    }

    return res.status(200).json({
      message: `Processed ${rows.length} CSV rows: ${successfulRows.length} imported, ${failedRows.length} rejected.`,
      totalRows: rows.length,
      importedCount: successfulRows.length,
      failedCount: failedRows.length,
      failedRows,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Stream export active products as CSV file
 * GET /api/admin/products/export-csv
 */
export async function exportProductsCsv(req, res, next) {
  try {
    const headers = [
      "_id",
      "sku",
      "name",
      "category",
      "price",
      "stock",
      "rating",
      "reviews",
      "active",
    ];

    let products = [];

    if (isDatabaseConnected()) {
      products = await Product.find({ active: true }).lean();
    } else {
      products = memoryProducts.filter((p) => p.active !== false);
    }

    const rows = products.map((p) => ({
      _id: String(p._id),
      sku: p.sku || "",
      name: p.name || "",
      category: p.category || "",
      price: p.price || 0,
      stock: p.stock || 0,
      rating: p.rating || 0,
      reviews: p.reviews || 0,
      active: p.active !== false ? "true" : "false",
    }));

    const csvContent = generateCsv(headers, rows);

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="catalog-export-${Date.now()}.csv"`
    );

    return res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
}

/**
 * Bulk update products (e.g. category-wide price discounts or stock adjustments)
 * PATCH /api/admin/products/bulk-update
 */
export async function bulkUpdateProducts(req, res, next) {
  try {
    const { category, priceMultiplier, stockIncrement } = req.body || {};

    if (!category && priceMultiplier === undefined && stockIncrement === undefined) {
      return res.status(400).json({
        message: "Provide category filter and either priceMultiplier or stockIncrement.",
      });
    }

    let modifiedCount = 0;

    if (isDatabaseConnected()) {
      const filter = { active: true };
      if (category && category !== "All") {
        filter.category = new RegExp(`^${category}$`, "i");
      }

      if (Number.isFinite(priceMultiplier)) {
        await Product.updateMany(filter, [
          {
            $set: {
              price: { $round: [{ $multiply: ["$price", priceMultiplier] }, 2] },
            },
          },
        ]);
      }

      if (Number.isFinite(stockIncrement)) {
        await Product.updateMany(filter, {
          $inc: { stock: stockIncrement },
        });
      }

      modifiedCount = await Product.countDocuments(filter);
    } else {
      memoryProducts.forEach((p) => {
        const matchesCategory =
          !category ||
          category === "All" ||
          p.category?.toLowerCase() === category.toLowerCase();

        if (matchesCategory && p.active !== false) {
          if (Number.isFinite(priceMultiplier)) {
            p.price = Math.round(p.price * priceMultiplier * 100) / 100;
          }
          if (Number.isFinite(stockIncrement)) {
            p.stock = Math.max(0, (p.stock || 0) + stockIncrement);
          }
          modifiedCount++;
        }
      });
    }

    // Purge products cache
    appCache.delPrefix("products:");

    return res.json({
      message: `Bulk update applied successfully to ${modifiedCount} products.`,
      modifiedCount,
    });
  } catch (error) {
    next(error);
  }
}

