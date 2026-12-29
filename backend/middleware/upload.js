import multer from "multer";

/**
 * Multer Memory Storage Configuration
 *
 * Stores the file temporarily as a Buffer in memory (req.file.buffer).
 * This is recommended for Cloudinary because the file streams directly to the cloud
 * without cluttering the local server hard drive.
 */
const storage = multer.memoryStorage();

/**
 * File filter to ensure only image files are accepted.
 */
function fileFilter(_req, file, cb) {
  const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/avif",
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only image files (JPEG, PNG, WebP, GIF, AVIF) are allowed."));
  }
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 Megabytes maximum
  },
});
