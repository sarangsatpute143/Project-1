import fs from "node:fs";
import path from "node:path";
import {
  isCloudinaryConfigured,
  uploadToCloudinary,
  deleteFromCloudinary,
} from "../services/cloudinaryService.js";

/**
 * Helper function to save a file buffer to local disk
 */
function saveToLocalDisk(file) {
  const uploadDir = path.join(process.cwd(), "uploads");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
  const safeBaseName = path
    .basename(file.originalname, ext)
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 40);
  const filename = `${safeBaseName}-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
  const filePath = path.join(uploadDir, filename);

  fs.writeFileSync(filePath, file.buffer);

  return {
    url: `/uploads/${filename}`,
    filename,
  };
}

/**
 * Upload single image:
 * - If Cloudinary is configured -> Uploads to Cloudinary (returns secure https URL).
 * - If Cloudinary keys are missing or rejected -> Gracefully falls back to local storage so product uploads never fail!
 */
export async function uploadSingleImage(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No image file provided." });
    }

    // 1. Try Cloudinary upload if credentials are provided in .env
    if (isCloudinaryConfigured()) {
      try {
        const folder = req.body.folder || "markethub/products";
        const result = await uploadToCloudinary(req.file.buffer, folder);

        return res.status(201).json({
          message: "Image uploaded to Cloudinary successfully.",
          storage: "cloudinary",
          url: result.secure_url,
          public_id: result.public_id,
          format: result.format,
          width: result.width,
          height: result.height,
          size: result.bytes,
        });
      } catch (cloudErr) {
        console.warn("Cloudinary upload failed, using local storage fallback:", cloudErr.message);

        // Fallback to local disk storage
        const local = saveToLocalDisk(req.file);
        return res.status(201).json({
          message: "Image saved to local storage (Cloudinary error: " + (cloudErr.message || "forbidden") + ").",
          storage: "local",
          url: local.url,
          filename: local.filename,
          size: req.file.size,
          mimetype: req.file.mimetype,
          warning: "Cloudinary returned 403. Ensure your API Key has Full Access permissions in Cloudinary Settings.",
        });
      }
    }

    // 2. Local disk fallback when Cloudinary credentials are not provided
    const local = saveToLocalDisk(req.file);
    return res.status(201).json({
      message: "Image uploaded to local storage.",
      storage: "local",
      url: local.url,
      filename: local.filename,
      size: req.file.size,
      mimetype: req.file.mimetype,
    });
  } catch (error) {
    console.error("Image upload error:", error);
    return res.status(500).json({
      message: "Failed to upload image.",
      error: error.message,
    });
  }
}

/**
 * Delete image from Cloudinary by public_id
 */
export async function deleteImage(req, res) {
  try {
    const { public_id } = req.body;

    if (!public_id) {
      return res.status(400).json({ message: "public_id is required to delete an image." });
    }

    if (!isCloudinaryConfigured()) {
      return res.status(400).json({ message: "Cloudinary credentials are not configured in .env." });
    }

    const result = await deleteFromCloudinary(public_id);

    return res.status(200).json({
      message: "Image deleted from Cloudinary successfully.",
      result,
    });
  } catch (error) {
    console.error("Image delete error:", error);
    return res.status(500).json({
      message: "Failed to delete image.",
      error: error.message,
    });
  }
}
