import mongoose from "mongoose";
import Product from "../models/Product.js";
import { memoryProducts } from "../data/memoryStore.js";
import { appCache } from "../utils/cache.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

export async function listProducts(req, res, next) {
  try {
    const {
      category,
      search,
      sort,
      minPrice,
      maxPrice,
      minRating,
      inStock,
      stockStatus,
    } = req.query || {};
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const minPriceNum =
      minPrice !== undefined && minPrice !== "" ? Number(minPrice) : null;
    const maxPriceNum =
      maxPrice !== undefined && maxPrice !== "" ? Number(maxPrice) : null;
    const minRatingNum =
      minRating !== undefined && minRating !== "" ? Number(minRating) : null;
    const onlyInStock = String(inStock || "").toLowerCase() === "true";
    const cleanStockStatus = String(stockStatus || "").trim().toLowerCase();

    // Cache key for read operations
    const cacheKey = `products:${category || "all"}:${search || ""}:${sort || "default"}:${minPrice || ""}:${maxPrice || ""}:${minRating || ""}:${onlyInStock}:${cleanStockStatus}:${page}:${limit}`;
    const cachedResponse = appCache.get(cacheKey);
    if (cachedResponse) {
      return res.json(cachedResponse);
    }

    let products;
    let totalCount = 0;

    if (isDatabaseConnected()) {
      const filter = { active: true };

      if (category && category !== "All") {
        filter.category = new RegExp(`^${category}$`, "i");
      }

      if (search) {
        // Use text index search when available, fallback to regex
        filter.$or = [
          { name: { $regex: search, $options: "i" } },
          { description: { $regex: search, $options: "i" } },
        ];
      }

      if (Number.isFinite(minPriceNum) || Number.isFinite(maxPriceNum)) {
        filter.price = {};
        if (Number.isFinite(minPriceNum)) filter.price.$gte = minPriceNum;
        if (Number.isFinite(maxPriceNum)) filter.price.$lte = maxPriceNum;
      }

      if (Number.isFinite(minRatingNum) && minRatingNum > 0) {
        filter.rating = { $gte: minRatingNum };
      }

      if (onlyInStock || cleanStockStatus === "in") {
        filter.stock = { $gt: 0 };
      } else if (cleanStockStatus === "low") {
        filter.stock = { $gt: 0, $lte: 5 };
      } else if (cleanStockStatus === "out") {
        filter.stock = { $lte: 0 };
      }

      let sortOptions = { createdAt: -1 };
      if (sort === "price-low") sortOptions = { price: 1 };
      else if (sort === "price-high") sortOptions = { price: -1 };
      else if (sort === "rating") sortOptions = { rating: -1 };

      totalCount = await Product.countDocuments(filter);

      // Auto-seed if database is completely empty
      if (
        totalCount === 0 &&
        !search &&
        !category &&
        !Number.isFinite(minPriceNum) &&
        !Number.isFinite(maxPriceNum) &&
        !onlyInStock
      ) {
        try {
          const inserted = await Product.insertMany(
            memoryProducts.map(({ _id, ...rest }) => rest)
          );
          totalCount = inserted.length;
        } catch {
          // ignore seed errors
        }
      }

      products = await Product.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .lean();
    } else {
      let filtered = memoryProducts.filter((product) => product.active !== false);

      if (category && category !== "All") {
        filtered = filtered.filter(
          (p) => p.category?.toLowerCase() === String(category).toLowerCase()
        );
      }

      if (search) {
        const query = String(search).toLowerCase();
        filtered = filtered.filter(
          (p) =>
            p.name?.toLowerCase().includes(query) ||
            p.description?.toLowerCase().includes(query)
        );
      }

      if (Number.isFinite(minPriceNum)) {
        filtered = filtered.filter((p) => Number(p.price) >= minPriceNum);
      }

      if (Number.isFinite(maxPriceNum)) {
        filtered = filtered.filter((p) => Number(p.price) <= maxPriceNum);
      }

      if (Number.isFinite(minRatingNum) && minRatingNum > 0) {
        filtered = filtered.filter((p) => Number(p.rating || 0) >= minRatingNum);
      }

      if (onlyInStock || cleanStockStatus === "in") {
        filtered = filtered.filter((p) => Number(p.stock ?? 0) > 0);
      } else if (cleanStockStatus === "low") {
        filtered = filtered.filter((p) => {
          const s = Number(p.stock ?? 0);
          return s > 0 && s <= 5;
        });
      } else if (cleanStockStatus === "out") {
        filtered = filtered.filter((p) => Number(p.stock ?? 0) <= 0);
      }

      if (sort === "price-low") {
        filtered.sort((a, b) => Number(a.price) - Number(b.price));
      } else if (sort === "price-high") {
        filtered.sort((a, b) => Number(b.price) - Number(a.price));
      } else if (sort === "rating") {
        filtered.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
      }

      totalCount = filtered.length;
      products = filtered.slice(skip, skip + limit);
    }

    const responseData = {
      products,
      pagination: {
        total: totalCount,
        page,
        pages: Math.ceil(totalCount / limit) || 1,
        limit,
      },
    };

    // Cache products for 60 seconds
    appCache.set(cacheKey, responseData, 60);

    return res.json(responseData);
  } catch (error) {
    next(error);
  }
}

export async function getProduct(req, res, next) {
  try {
    const productId = req.params.id;
    let product;

    if (isDatabaseConnected()) {
      if (mongoose.Types.ObjectId.isValid(productId)) {
        product = await Product.findOne({
          _id: productId,
          active: true,
        }).lean();
      }
    } else {
      product = memoryProducts.find(
        (item) =>
          String(item._id) === String(productId) && item.active !== false
      );
    }

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    return res.json({ product });
  } catch (error) {
    next(error);
  }
}

export async function createProduct(req, res, next) {
  try {
    const {
      name,
      category,
      price,
      compareAt = 0,
      rating = 5,
      reviews = 0,
      badge = "",
      stock = 0,
      image,
      images = [],
      sku = "",
      variants = [],
      description = "",
    } = req.body || {};

    if (!name || !category || price === undefined || !image) {
      return res.status(400).json({
        message: "Name, category, price, and image are required.",
      });
    }

    const productData = {
      name: String(name).trim(),
      category: String(category).trim(),
      price: Number(price),
      compareAt: Number(compareAt) || 0,
      rating: Number(rating) || 5,
      reviews: Number(reviews) || 0,
      badge: String(badge).trim(),
      stock: Number(stock) || 0,
      image: String(image).trim(),
      images: Array.isArray(images) && images.length > 0 ? images : [String(image).trim()],
      sku: String(sku || "").trim().toUpperCase(),
      variants: Array.isArray(variants) ? variants : [],
      description: String(description).trim(),
      active: true,
    };

    let newProduct;
    if (isDatabaseConnected()) {
      newProduct = await Product.create(productData);
    } else {
      newProduct = {
        _id: `prod_${Date.now()}`,
        ...productData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      memoryProducts.unshift(newProduct);
    }

    // Invalidate product caches on new addition
    appCache.delPrefix("products:");

    return res.status(201).json({
      message: "Product created successfully.",
      product: newProduct,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateProduct(req, res, next) {
  try {
    const productId = req.params.id;
    const updates = req.body || {};

    let updatedProduct;
    if (isDatabaseConnected()) {
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return res.status(400).json({ message: "Invalid product ID." });
      }
      updatedProduct = await Product.findByIdAndUpdate(
        productId,
        { $set: updates },
        { new: true, runValidators: true }
      );
    } else {
      const index = memoryProducts.findIndex(
        (p) => String(p._id) === String(productId)
      );
      if (index !== -1) {
        memoryProducts[index] = {
          ...memoryProducts[index],
          ...updates,
          updatedAt: new Date().toISOString(),
        };
        updatedProduct = memoryProducts[index];
      }
    }

    if (!updatedProduct) {
      return res.status(404).json({ message: "Product not found." });
    }

    // Invalidate cache
    appCache.delPrefix("products:");

    return res.json({
      message: "Product updated successfully.",
      product: updatedProduct,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    const productId = req.params.id;

    if (isDatabaseConnected()) {
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return res.status(400).json({ message: "Invalid product ID." });
      }
      // Soft-delete by setting active: false
      const product = await Product.findByIdAndUpdate(
        productId,
        { $set: { active: false } },
        { new: true }
      );
      if (!product) {
        return res.status(404).json({ message: "Product not found." });
      }
    } else {
      const index = memoryProducts.findIndex(
        (p) => String(p._id) === String(productId)
      );
      if (index === -1) {
        return res.status(404).json({ message: "Product not found." });
      }
      memoryProducts[index].active = false;
    }

    // Invalidate cache
    appCache.delPrefix("products:");

    return res.json({ message: "Product removed successfully." });
  } catch (error) {
    next(error);
  }
}

/**
 * Add a new variant (Size, Color, SKU) to an existing product (Phase 13)
 */
export async function addVariant(req, res, next) {
  try {
    const productId = req.params.id;
    const { sku, attributes = {}, price, compareAt = 0, stock = 0, image = "" } = req.body || {};

    const cleanSku = String(sku || "").trim().toUpperCase();
    const numPrice = Number(price);

    if (!cleanSku || !Number.isFinite(numPrice) || numPrice < 0) {
      return res.status(400).json({ message: "Valid SKU and price are required for a variant." });
    }

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(productId)) {
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found." });
      }

      const skuExists = product.variants.some((v) => v.sku === cleanSku);
      if (skuExists) {
        return res.status(409).json({ message: "A variant with this SKU already exists on this product." });
      }

      product.variants.push({
        sku: cleanSku,
        attributes: {
          size: String(attributes.size || "").trim(),
          color: String(attributes.color || "").trim(),
          material: String(attributes.material || "").trim(),
        },
        price: numPrice,
        compareAt: Number(compareAt) || 0,
        stock: Math.max(0, parseInt(stock) || 0),
        image: String(image || "").trim(),
      });

      // Recalculate total stock from variants
      product.stock = product.variants.reduce((sum, v) => sum + v.stock, 0);
      await product.save();

      appCache.delPrefix("products:");

      return res.status(201).json({
        message: "Variant added successfully.",
        product,
      });
    }

    return res.status(503).json({ message: "Database connection required for variant updates." });
  } catch (error) {
    next(error);
  }
}

/**
 * Update an existing product variant
 */
export async function updateVariant(req, res, next) {
  try {
    const { id: productId, variantId } = req.params;
    const updates = req.body || {};

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(productId)) {
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found." });
      }

      const variant = product.variants.id(variantId);
      if (!variant) {
        return res.status(404).json({ message: "Variant not found." });
      }

      if (updates.sku) variant.sku = String(updates.sku).trim().toUpperCase();
      if (updates.price !== undefined) variant.price = Number(updates.price);
      if (updates.compareAt !== undefined) variant.compareAt = Number(updates.compareAt);
      if (updates.stock !== undefined) variant.stock = Math.max(0, parseInt(updates.stock) || 0);
      if (updates.image !== undefined) variant.image = String(updates.image).trim();
      if (updates.attributes) {
        variant.attributes = {
          ...variant.attributes,
          ...updates.attributes,
        };
      }

      product.stock = product.variants.reduce((sum, v) => sum + v.stock, 0);
      await product.save();

      appCache.delPrefix("products:");

      return res.json({ message: "Variant updated successfully.", product });
    }

    return res.status(503).json({ message: "Database connection required." });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete a product variant
 */
export async function deleteVariant(req, res, next) {
  try {
    const { id: productId, variantId } = req.params;

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(productId)) {
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found." });
      }

      product.variants = product.variants.filter((v) => String(v._id) !== String(variantId));
      product.stock = product.variants.reduce((sum, v) => sum + v.stock, 0);
      await product.save();

      appCache.delPrefix("products:");

      return res.json({ message: "Variant removed successfully.", product });
    }

    return res.status(503).json({ message: "Database connection required." });
  } catch (error) {
    next(error);
  }
}
