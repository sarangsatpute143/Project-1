const env =
  typeof import.meta !== "undefined" && import.meta.env
    ? import.meta.env
    : ({} as Record<string, string | undefined>);

const CLOUD_NAME = env.VITE_CLOUDINARY_CLOUD_NAME || "mxva3z4y";
const UPLOAD_PRESET = env.VITE_CLOUDINARY_UPLOAD_PRESET || "";
const API_URL = env.VITE_API_URL || "http://localhost:5000/api";
const BACKEND_BASE = API_URL.replace(/\/api\/?$/, "");

export interface CloudinaryOptions {
  width?: number;
  height?: number;
  crop?: string;
  gravity?: string;
  quality?: string | number;
  format?: string;
  dprAuto?: boolean;
  fallback?: string;
}

export interface DirectUploadOptions {
  cloudName?: string;
  uploadPreset?: string;
  folder?: string;
  tags?: string[];
  onProgress?: (percent: number) => void;
}

export function isCloudinaryUrl(url?: string | null): boolean {
  if (!url || typeof url !== "string") return false;
  return url.includes("res.cloudinary.com") || url.includes("cloudinary.com");
}

export function getCloudinaryUrl(
  urlOrPublicId?: string | null,
  options: CloudinaryOptions = {},
): string {
  if (!urlOrPublicId || typeof urlOrPublicId !== "string") return "";

  const {
    width,
    height,
    crop = width && height ? "fill" : "limit",
    gravity = "auto",
    quality = "auto",
    format = "auto",
    dprAuto = true,
  } = options;

  const transforms: string[] = [];
  if (format) transforms.push(`f_${format}`);
  if (quality) transforms.push(`q_${quality}`);
  if (dprAuto) transforms.push("dpr_auto");
  if (crop) transforms.push(`c_${crop}`);
  if (width) transforms.push(`w_${Math.round(width)}`);
  if (height) transforms.push(`h_${Math.round(height)}`);
  if ((crop === "fill" || crop === "thumb") && gravity) {
    transforms.push(`g_${gravity}`);
  }

  const transformString = transforms.join(",");

  if (isCloudinaryUrl(urlOrPublicId)) {
    const uploadMarker = "/upload/";
    const uploadIndex = urlOrPublicId.indexOf(uploadMarker);
    if (uploadIndex === -1) return urlOrPublicId;

    const prefix = urlOrPublicId.slice(0, uploadIndex + uploadMarker.length);
    const suffix = urlOrPublicId.slice(uploadIndex + uploadMarker.length);
    const isTransformed = /^([a-z]_[a-z0-9_:,]+\/)/i.test(suffix);

    if (isTransformed) {
      return `${prefix}${transformString}/${suffix.replace(/^([a-z]_[a-z0-9_:,]+\/)/i, "")}`;
    }

    return `${prefix}${transformString}/${suffix}`;
  }

  if (
    !urlOrPublicId.startsWith("http://") &&
    !urlOrPublicId.startsWith("https://") &&
    !urlOrPublicId.startsWith("/") &&
    !urlOrPublicId.startsWith("data:") &&
    !urlOrPublicId.startsWith("blob:")
  ) {
    return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${transformString}/${urlOrPublicId}`;
  }

  return urlOrPublicId;
}

export function getOptimizedImageUrl(
  url?: string | null,
  options: CloudinaryOptions = {},
): string {
  if (!url || typeof url !== "string") {
    return options.fallback || "";
  }

  if (url.startsWith("/uploads/") || url.startsWith("uploads/")) {
    const cleanPath = url.startsWith("/") ? url : `/${url}`;
    return `${BACKEND_BASE}${cleanPath}`;
  }

  if (
    isCloudinaryUrl(url) ||
    (!url.startsWith("http://") &&
      !url.startsWith("https://") &&
      !url.startsWith("data:") &&
      !url.startsWith("blob:"))
  ) {
    return getCloudinaryUrl(url, options);
  }

  return url;
}

export function getCloudinaryThumbnail(
  urlOrPublicId?: string | null,
  size = 160,
): string {
  return getOptimizedImageUrl(urlOrPublicId, {
    width: size,
    height: size,
    crop: "fill",
    gravity: "auto",
    quality: "auto",
  });
}

export function getCloudinarySrcSet(
  urlOrPublicId?: string | null,
  widths = [320, 480, 640, 800, 1024, 1280],
): string {
  if (!urlOrPublicId || !isCloudinaryUrl(urlOrPublicId)) return "";

  return widths
    .map((w) => `${getCloudinaryUrl(urlOrPublicId, { width: w })} ${w}w`)
    .join(", ");
}

export async function uploadToCloudinaryDirect(
  file: File | Blob,
  options: DirectUploadOptions = {},
): Promise<Record<string, unknown>> {
  const cloudName = options.cloudName || CLOUD_NAME;
  const uploadPreset = options.uploadPreset || UPLOAD_PRESET;
  const folder = options.folder || "markethub/products";

  if (!cloudName) {
    throw new Error(
      "Cloudinary cloud name is missing. Please check your VITE_CLOUDINARY_CLOUD_NAME config.",
    );
  }
  if (!uploadPreset) {
    throw new Error(
      "Cloudinary unsigned upload preset is required for direct browser uploads. Configure VITE_CLOUDINARY_UPLOAD_PRESET or use backend upload.",
    );
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);
  if (folder) formData.append("folder", folder);
  if (Array.isArray(options.tags) && options.tags.length > 0) {
    formData.append("tags", options.tags.join(","));
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

  if (typeof options.onProgress === "function") {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", endpoint);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          options.onProgress?.(percent);
        }
      };

      xhr.onload = () => {
        let result: Record<string, unknown> = {};
        try {
          result = JSON.parse(xhr.responseText);
        } catch {
          // ignore parse error
        }

        if (xhr.status >= 200 && xhr.status < 300) {
          resolve({
            message: "Image uploaded directly to Cloudinary.",
            storage: "cloudinary",
            url: result.secure_url || result.url,
            public_id: result.public_id,
            format: result.format,
            width: result.width,
            height: result.height,
            size: result.bytes,
            original: result,
          });
        } else {
          const errObj = result.error as { message?: string } | undefined;
          reject(
            new Error(
              errObj?.message ||
                `Cloudinary upload failed with HTTP status ${xhr.status}`,
            ),
          );
        }
      };

      xhr.onerror = () =>
        reject(new Error("Network connection error during Cloudinary upload."));
      xhr.send(formData);
    });
  }

  const response = await fetch(endpoint, {
    method: "POST",
    body: formData,
  });

  const result = (await response.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;

  if (!response.ok) {
    const errObj = result.error as { message?: string } | undefined;
    throw new Error(
      errObj?.message ||
        `Cloudinary upload failed with HTTP ${response.status}`,
    );
  }

  return {
    message: "Image uploaded directly to Cloudinary.",
    storage: "cloudinary",
    url: result.secure_url || result.url,
    public_id: result.public_id,
    format: result.format,
    width: result.width,
    height: result.height,
    size: result.bytes,
    original: result,
  };
}
