import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, Plus, Star } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useWishlist } from "../../context/WishlistContext";
import { getCloudinarySrcSet, getOptimizedImageUrl } from "../../utils/cloudinary";
import { money } from "../../utils/format";
import ProductImage from "./ProductImage";

function getVariantLabel(variant) {
  return (
    [
      variant.attributes?.size,
      variant.attributes?.color,
      variant.attributes?.material,
    ]
      .filter(Boolean)
      .join(" / ") || variant.sku
  );
}

/**
 * Single product card with image, badges, wishlist heart, optional variant chips, and Add button.
 */
export default function ProductCard({ product, onAdd }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const { isSaved, toggleSaved } = useWishlist();
  const navigate = useNavigate();

  const variants = Array.isArray(product?.variants) ? product.variants : [];
  const defaultVariant =
    variants.find((v) => Number(v.stock ?? 0) > 0) || variants[0] || null;
  const [selectedSku, setSelectedSku] = useState(
    () => defaultVariant?.sku || "",
  );

  if (!product) return null;

  const activeVariant =
    variants.find((v) => v.sku === selectedSku) || defaultVariant;
  const productId = String(product._id || product.id || "");
  const saved = isSaved(productId);

  const price = Number(activeVariant?.price ?? product.price ?? 0);
  const compareAt = Number(activeVariant?.compareAt ?? product.compareAt ?? 0);
  const hasDiscount = compareAt > price;
  const discountPercent = hasDiscount
    ? Math.round((1 - price / compareAt) * 100)
    : 0;

  const stock = Number(activeVariant?.stock ?? product.stock ?? 0);
  const isOutOfStock = stock <= 0;
  const productLink = `/products/${product.slug || productId}`;
  const rawImage = activeVariant?.image || product.image || product.images?.[0];
  const displayImage = getOptimizedImageUrl(rawImage, {
    width: 400,
    height: 320,
    crop: "fill",
  });
  const displaySrcSet = getCloudinarySrcSet(rawImage, [320, 480, 640]);

  async function handleWishlistClick() {
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(productLink)}`);
      return;
    }
    try {
      const res = await toggleSaved(product);
      showToast(
        res?.message ||
          (res?.saved ? "Saved to wishlist." : "Removed from wishlist."),
      );
    } catch (err) {
      showToast(err?.message || "Could not update wishlist.");
    }
  }

  function handleAddClick() {
    const cartPayload = activeVariant
      ? {
          ...product,
          price,
          stock,
          image: displayImage || product.image,
          variantId: activeVariant._id,
          variantSku: activeVariant.sku,
        }
      : product;

    onAdd?.(cartPayload);
  }

  return (
    <article>
      <button
        type="button"
        className={`product-card-heart${saved ? " is-saved" : ""}`}
        onClick={handleWishlistClick}
        aria-pressed={saved}
        aria-label={
          saved
            ? `Remove ${product.name} from wishlist`
            : `Save ${product.name} to wishlist`
        }
      >
        <Heart
          size={16}
          fill={saved ? "currentColor" : "none"}
          aria-hidden="true"
        />
      </button>

      <Link to={productLink}>
        <div className="product-card-media">
          <ProductImage
            src={displayImage}
            srcSet={displaySrcSet}
            sizes="(max-width: 600px) 50vw, 260px"
            alt={product.name}
          />

          {(product.badge || hasDiscount) && (
            <div className="product-card-badges">
              {product.badge && (
                <span className="product-card-badge">{product.badge}</span>
              )}
              {hasDiscount && (
                <span className="product-card-discount">
                  -{discountPercent}%
                </span>
              )}
            </div>
          )}
        </div>

        <p>{product.category}</p>
        <h2>{product.name}</h2>

        <p>
          <Star size={16} fill="#f59e0b" color="#f59e0b" aria-hidden="true" />
          {product.rating || 4.7} ({product.reviews || 0})
        </p>

        <p>
          {money(price)}
          {hasDiscount && <del>{money(compareAt)}</del>}
        </p>
      </Link>

      {variants.length > 0 && (
        <div
          className="product-card-variants"
          role="group"
          aria-label={`Select option for ${product.name}`}
        >
          {variants.slice(0, 4).map((variant) => {
            const isSelected = activeVariant?.sku === variant.sku;
            return (
              <button
                type="button"
                key={variant._id || variant.sku}
                className={`product-variant-pill${isSelected ? " is-selected" : ""}`}
                aria-pressed={isSelected}
                onClick={() => setSelectedSku(variant.sku)}
              >
                {getVariantLabel(variant)}
              </button>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={handleAddClick}
        disabled={isOutOfStock}
        aria-label={
          isOutOfStock
            ? `Out of Stock: ${product.name}`
            : `Add to Cart: ${product.name}`
        }
      >
        <Plus size={16} aria-hidden="true" />
        {isOutOfStock ? "Out of Stock" : "Add to Cart"}
      </button>
    </article>
  );
}
