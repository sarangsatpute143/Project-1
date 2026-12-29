import { downloadBlobFile } from "../../utils/format";

export const ORDER_STATUSES = [
  "Pending Payment",
  "Payment Review",
  "Received",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

/**
 * Extracts a safe display message from an unknown error value.
 */
export function getErrorMessage(err, fallback) {
  if (typeof err === "string" && err.trim()) {
    return err;
  }

  return err?.message || fallback;
}

/**
 * Returns a normalized string identifier from Mongo `_id` or `id`.
 */
export function getRecordId(record) {
  const raw = record?._id ?? record?.id;
  return raw ? String(raw) : "";
}

/**
 * Triggers a browser file download from a Blob object.
 */
export function saveBlobDownload(blob, filename) {
  downloadBlobFile(blob, filename);
}
