import express from "express";
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  addVariant,
  updateVariant,
  deleteVariant,
} from "../controllers/productController.js";
import {
  listProductReviews,
  createProductReview,
  listAllReviewsAdmin,
  deleteProductReview,
} from "../controllers/reviewController.js";
import { requireAuth } from "../middleware/auth.js";
import { hasPermission } from "../middleware/rbac.js";

const router = express.Router();

// Admin / Support review moderation (must be declared before /:id)
router.get(
  "/reviews/admin",
  requireAuth,
  hasPermission("reviews:manage"),
  listAllReviewsAdmin
);

router.get("/", listProducts);
router.get("/:id", getProduct);
router.post("/", requireAuth, hasPermission("products:write"), createProduct);
router.put("/:id", requireAuth, hasPermission("products:write"), updateProduct);
router.delete("/:id", requireAuth, hasPermission("products:delete"), deleteProduct);

// Phase 13: Product Variants & SKU Matrix
router.post("/:id/variants", requireAuth, hasPermission("products:write"), addVariant);
router.put("/:id/variants/:variantId", requireAuth, hasPermission("products:write"), updateVariant);
router.delete("/:id/variants/:variantId", requireAuth, hasPermission("products:delete"), deleteVariant);

// Reviews & Ratings
router.get("/:id/reviews", listProductReviews);
router.post("/:id/reviews", requireAuth, createProductReview);
router.delete("/:id/reviews/:reviewId", requireAuth, deleteProductReview);

export default router;
