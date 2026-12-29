import { useCallback, useEffect, useMemo, useState } from "react";
import { getProduct, getProductReviews } from "../services/api";
import type { Product, ProductVariant } from "../types";
import { getOptimizedImageUrl } from "../utils/cloudinary";
import { recordRecentlyViewedProduct } from "../utils/recentlyViewed";

export interface ProductReviewEntry {
  _id?: string;
  userName?: string;
  rating: number;
  comment: string;
  createdAt?: string;
}

/**
 * Loads a product and its reviews, records it in recently-viewed history,
 * and manages gallery image, variant, and quantity selection state.
 */
export default function useProductDetail(id?: string) {
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<ProductReviewEntry[]>([]);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState("");

  const [selectedImage, setSelectedImage] = useState("");
  const [selectedVariant, setSelectedVariant] =
    useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!id) return undefined;

    let isCancelled = false;

    async function loadProductDetails() {
      try {
        setLoading(true);
        setError("");
        setSelectedVariant(null);
        setQuantity(1);

        const [productData, reviewsData] = await Promise.all([
          getProduct(id as string),
          getProductReviews(id as string).catch(() => []),
        ]);

        if (isCancelled) return;

        setProduct(productData);
        setReviews(
          Array.isArray(reviewsData)
            ? (reviewsData as ProductReviewEntry[])
            : [],
        );
        recordRecentlyViewedProduct(productData);

        const gallery =
          Array.isArray(productData?.images) && productData.images.length > 0
            ? productData.images
            : [productData?.image].filter((url): url is string => Boolean(url));
        setSelectedImage(gallery[0] || "");
      } catch (err) {
        if (!isCancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load product details.",
          );
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadProductDetails();

    return () => {
      isCancelled = true;
    };
  }, [id]);

  const galleryImages = useMemo(() => {
    if (!product) return [];
    const rawGallery =
      Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : [product.image].filter((url): url is string => Boolean(url));
    return rawGallery
      .map((url) => getOptimizedImageUrl(url))
      .filter(Boolean);
  }, [product]);

  const activeImage =
    getOptimizedImageUrl(selectedVariant?.image) ||
    getOptimizedImageUrl(selectedImage) ||
    galleryImages[0] ||
    "";
  const activePrice = Number(selectedVariant?.price ?? product?.price ?? 0);
  const activeCompareAt = Number(
    selectedVariant?.compareAt ?? product?.compareAt ?? 0,
  );
  const activeStock = Number(selectedVariant?.stock ?? product?.stock ?? 0);
  const hasDiscount = activeCompareAt > activePrice;
  const discountPercent = hasDiscount
    ? Math.round((1 - activePrice / activeCompareAt) * 100)
    : 0;

  const selectVariant = useCallback((variant: ProductVariant) => {
    setSelectedVariant(variant);
    const variantStock = Math.max(1, Number(variant?.stock ?? 1));
    setQuantity((prev) => Math.min(prev, variantStock));
  }, []);

  const addReview = useCallback((newReview: ProductReviewEntry) => {
    setReviews((prev) => [newReview, ...prev]);
  }, []);

  const removeReview = useCallback((reviewId: string) => {
    setReviews((prev) =>
      prev.filter((rev) => String(rev._id || "") !== String(reviewId)),
    );
  }, []);

  return {
    product,
    reviews,
    loading: Boolean(id) && loading,
    error,
    selectedVariant,
    quantity,
    setQuantity,
    setSelectedImage,
    selectVariant,
    addReview,
    removeReview,
    galleryImages,
    activeImage,
    activePrice,
    activeCompareAt,
    activeStock,
    hasDiscount,
    discountPercent,
  };
}
