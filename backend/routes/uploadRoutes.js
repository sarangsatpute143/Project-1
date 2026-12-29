import express from "express";
import { uploadSingleImage, deleteImage } from "../controllers/uploadController.js";
import { upload } from "../middleware/upload.js";
import { requireAuth } from "../middleware/auth.js";
import { hasPermission } from "../middleware/rbac.js";

const router = express.Router();

/**
 * @route   POST /api/admin/upload
 * @desc    Upload product image (Cloudinary or local storage)
 * @access  Private (Admin or Catalog Manager)
 */
router.post("/", requireAuth, hasPermission("products:write"), upload.single("image"), uploadSingleImage);

/**
 * @route   DELETE /api/admin/upload
 * @desc    Delete an image from Cloudinary by public_id
 * @access  Private (Admin or Catalog Manager)
 */
router.delete("/", requireAuth, hasPermission("products:delete"), deleteImage);

export default router;
