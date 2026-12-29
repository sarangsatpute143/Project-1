import { useState } from "react";
import { Package } from "lucide-react";

/**
 * Product image with graceful fallback icon when the image URL is missing or fails to load.
 */
export default function ProductImage({
  src,
  srcSet = "",
  sizes = "",
  alt = "",
  className = "",
  fallbackClassName = "sf-card-img-fallback",
  iconSize = 32,
  loading = "lazy",
}) {
  const [failedSrc, setFailedSrc] = useState("");
  const showFallback = !src || failedSrc === src;

  if (showFallback) {
    return (
      <div className={fallbackClassName} aria-hidden="true">
        <Package size={iconSize} />
      </div>
    );
  }

  return (
    <img
      src={src}
      srcSet={srcSet || undefined}
      sizes={srcSet && sizes ? sizes : undefined}
      alt={alt}
      className={className || undefined}
      loading={loading}
      decoding="async"
      onError={() => setFailedSrc(src)}
    />
  );
}
