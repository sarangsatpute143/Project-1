import mongoose from "mongoose";
import Review from "../models/Review.js";
import Product from "../models/Product.js";
import { memoryProducts } from "../data/memoryStore.js";
import { userHasPermission } from "../middleware/rbac.js";
import { appCache } from "../utils/cache.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

// In-memory fallback review store for tests and offline resilience
const memoryReviews = [];

async function recalculateProductRating(productId) {
  if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(String(productId))) {
    const product = await Product.findById(productId);
    if (!product) return;

    const stats = await Review.aggregate([
      { $match: { productId: new mongoose.Types.ObjectId(String(productId)) } },
      {
        $group: {
          _id: "$productId",
          avgRating: { $avg: "$rating" },
          count: { $sum: 1 },
        },
      },
    ]);

    product.rating = stats.length > 0 ? Math.round(stats[0].avgRating * 10) / 10 : 5;
    product.reviews = stats.length > 0 ? stats[0].count : 0;
    await product.save();
    appCache.delPrefix("products:");
    return;
  }

  const memoryProduct = memoryProducts.find(
    (p) => String(p._id) === String(productId)
  );
  if (!memoryProduct) return;

  const related = memoryReviews.filter(
    (r) => String(r.productId) === String(productId)
  );
  memoryProduct.rating =
    related.length > 0
      ? Math.round(
          (related.reduce((sum, r) => sum + r.rating, 0) / related.length) * 10
        ) / 10
      : 5;
  memoryProduct.reviews = related.length;
  appCache.delPrefix("products:");
}

export async function listProductReviews(req, res, next) {
  try {
    const productId = req.params.id;

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(productId)) {
      const reviews = await Review.find({ productId })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();

      return res.json({ reviews });
    }

    const reviews = memoryReviews
      .filter((r) => String(r.productId) === String(productId))
      .reverse();

    return res.json({ reviews });
  } catch (error) {
    next(error);
  }
}

export async function createProductReview(req, res, next) {
  try {
    const productId = req.params.id;
    const userId = req.user._id;
    const userName = req.user.name || "Customer";
    const { rating, comment } = req.body || {};

    const numRating = Number(rating);
    if (!Number.isFinite(numRating) || numRating < 1 || numRating > 5) {
      return res
        .status(400)
        .json({ message: "Rating must be between 1 and 5." });
    }

    const trimmedComment = String(comment || "").trim();
    if (trimmedComment.length < 3) {
      return res
        .status(400)
        .json({ message: "Comment must be at least 3 characters." });
    }

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(productId)) {
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found." });
      }

      // Check for existing review by this user
      const existing = await Review.findOne({ productId, userId });
      if (existing) {
        return res
          .status(409)
          .json({ message: "You have already reviewed this product." });
      }

      const review = await Review.create({
        productId,
        userId,
        userName,
        rating: numRating,
        comment: trimmedComment,
      });

      // Recalculate average rating and review count
      const stats = await Review.aggregate([
        { $match: { productId: new mongoose.Types.ObjectId(productId) } },
        {
          $group: {
            _id: "$productId",
            avgRating: { $avg: "$rating" },
            count: { $sum: 1 },
          },
        },
      ]);

      if (stats.length > 0) {
        product.rating = Math.round(stats[0].avgRating * 10) / 10;
        product.reviews = stats[0].count;
        await product.save();
      }

      // Invalidate product cache
      appCache.delPrefix("products:");

      return res.status(201).json({
        message: "Review submitted successfully.",
        review,
      });
    }

    // In-memory fallback
    const memoryProduct = memoryProducts.find(
      (p) => String(p._id) === String(productId)
    );
    if (!memoryProduct) {
      return res.status(404).json({ message: "Product not found." });
    }

    const alreadyReviewed = memoryReviews.some(
      (r) =>
        String(r.productId) === String(productId) &&
        String(r.userId) === String(userId)
    );
    if (alreadyReviewed) {
      return res
        .status(409)
        .json({ message: "You have already reviewed this product." });
    }

    const review = {
      _id: `rev_${Date.now()}`,
      productId: String(productId),
      userId: String(userId),
      userName,
      rating: numRating,
      comment: trimmedComment,
      createdAt: new Date().toISOString(),
    };
    memoryReviews.push(review);

    const relatedReviews = memoryReviews.filter(
      (r) => String(r.productId) === String(productId)
    );
    const avgRating =
      relatedReviews.reduce((sum, r) => sum + r.rating, 0) /
      relatedReviews.length;

    memoryProduct.rating = Math.round(avgRating * 10) / 10;
    memoryProduct.reviews = relatedReviews.length;

    appCache.delPrefix("products:");

    return res.status(201).json({
      message: "Review submitted successfully.",
      review,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Staff / Admin lists paginated customer reviews for moderation
 * GET /api/products/reviews/admin
 */
export async function listAllReviewsAdmin(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query?.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query?.limit) || 10));
    const search = String(req.query?.search || "").trim();
    const skip = (page - 1) * limit;

    if (isDatabaseConnected()) {
      const filter = search
        ? {
            $or: [
              { userName: { $regex: search, $options: "i" } },
              { comment: { $regex: search, $options: "i" } },
            ],
          }
        : {};

      const [total, rawReviews] = await Promise.all([
        Review.countDocuments(filter),
        Review.find(filter)
          .populate("productId", "name category")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
      ]);

      const reviews = rawReviews.map((rev) => ({
        ...rev,
        productName: rev.productId?.name || "Product",
        productId: rev.productId?._id ? String(rev.productId._id) : String(rev.productId || ""),
      }));

      return res.json({
        reviews,
        total,
        page,
        pages: Math.ceil(total / limit) || 1,
        limit,
      });
    }

    const q = search.toLowerCase();
    const enriched = [...memoryReviews]
      .reverse()
      .map((rev) => {
        const prod = memoryProducts.find(
          (p) => String(p._id) === String(rev.productId)
        );
        return {
          ...rev,
          productName: prod?.name || "Product",
        };
      })
      .filter((rev) => {
        if (!q) return true;
        return (
          String(rev.userName || "").toLowerCase().includes(q) ||
          String(rev.comment || "").toLowerCase().includes(q) ||
          String(rev.productName || "").toLowerCase().includes(q)
        );
      });

    return res.json({
      reviews: enriched.slice(skip, skip + limit),
      total: enriched.length,
      page,
      pages: Math.ceil(enriched.length / limit) || 1,
      limit,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Author or staff with reviews:manage permission deletes a review
 * DELETE /api/products/:id/reviews/:reviewId
 */
export async function deleteProductReview(req, res, next) {
  try {
    const { id: productId, reviewId } = req.params;
    const canModerate = userHasPermission(req.user, "reviews:manage");

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(String(reviewId))) {
      const review = await Review.findById(reviewId);
      if (!review) {
        return res.status(404).json({ message: "Review not found." });
      }

      if (!canModerate && String(review.userId) !== String(req.user._id)) {
        return res.status(403).json({
          message: "You can only delete your own reviews.",
        });
      }

      await Review.deleteOne({ _id: reviewId });
      await recalculateProductRating(review.productId || productId);
      return res.json({ message: "Review deleted." });
    }

    const idx = memoryReviews.findIndex(
      (r) => String(r._id) === String(reviewId)
    );
    if (idx === -1) {
      return res.status(404).json({ message: "Review not found." });
    }

    const target = memoryReviews[idx];
    if (!canModerate && String(target.userId) !== String(req.user._id)) {
      return res.status(403).json({
        message: "You can only delete your own reviews.",
      });
    }

    memoryReviews.splice(idx, 1);
    await recalculateProductRating(target.productId || productId);
    return res.json({ message: "Review deleted." });
  } catch (error) {
    next(error);
  }
}
