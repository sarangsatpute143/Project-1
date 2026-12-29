import { v2 as cloudinary } from "cloudinary";

/**
 * Cloudinary Configuration
 * Reads credentials from your .env file:
 * - CLOUDINARY_CLOUD_NAME (or CLOUDINARY_NAME)
 * - CLOUDINARY_API_KEY
 * - CLOUDINARY_API_SECRET
 */
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true, // Always return https:// URLs
});

export default cloudinary;
