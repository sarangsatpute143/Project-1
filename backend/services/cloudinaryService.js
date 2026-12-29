import { Readable } from "node:stream";
import cloudinary from "../config/cloudinary.js";

/**
 * Checks if all required Cloudinary environment variables are set in .env
 * @returns {boolean} True if configured, false otherwise
 */
export function isCloudinaryConfigured() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_NAME;
  return Boolean(
    cloudName &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
}

/**
 * Upload an in-memory file buffer directly to Cloudinary using streams.
 * This avoids storing temporary files on the local server disk.
 *
 * @param {Buffer} fileBuffer - The buffer from multer (req.file.buffer)
 * @param {string} [folder="markethub/products"] - Folder path in Cloudinary media library
 * @returns {Promise<Object>} Resolves with Cloudinary upload result (secure_url, public_id, etc.)
 */
export function uploadToCloudinary(fileBuffer, folder = "markethub/products") {
  return new Promise((resolve, reject) => {
    // 1. Create a stream that sends the image data directly to Cloudinary
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve(result);
      }
    );

    // 2. Convert memory buffer to readable stream and pipe it to Cloudinary
    const readable = new Readable();
    readable.push(fileBuffer);
    readable.push(null); // Signal end of file
    readable.pipe(uploadStream);
  });
}

/**
 * Delete an image from Cloudinary using its public_id.
 *
 * @param {string} publicId - The Cloudinary public_id (e.g., "markethub/products/sample-id")
 * @returns {Promise<Object>} Deletion result from Cloudinary
 */
export async function deleteFromCloudinary(publicId) {
  return await cloudinary.uploader.destroy(publicId);
}
