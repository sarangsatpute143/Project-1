import { Heart, ShoppingCart, Star } from "lucide-react";
import { money } from "../../utils/format";
import PincodeChecker from "./PincodeChecker";
import SubscribeBox from "./SubscribeBox";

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
 * Product details purchase column: pricing, variant chips, stock status,
 * quantity selector, Add to Cart / Wishlist actions, subscription, and pincode check.
 */
export default function ProductPurchasePanel({
  product,
  routeId,
  reviewsCount,
  selectedVariant,
  onSelectVariant,
  activePrice,
  activeCompareAt,
  activeStock,
  hasDiscount,
  discountPercent,
  quantity,
  onQuantityChange,
  savedInWishlist,
  onAddToCart,
  onToggleWishlist,
}) {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const productRecordId = product._id || routeId;

  return (
    <div className="sf-product-info">
      <div className="sf-pill-row">
        <span className="sf-category-tag">{product.category}</span>
        {product.badge && <span className="sf-badge">{product.badge}</span>}
      </div>

      <h1>{product.name}</h1>

      <div className="sf-rating-row">
        <Star size={16} fill="#f59e0b" color="#f59e0b" aria-hidden="true" />
        <strong>{product.rating || 4.7}</strong>
        <span className="sf-muted">({reviewsCount} reviews)</span>
      </div>

      <div className="sf-price-row">
        <strong className="sf-price">{money(activePrice)}</strong>
        {hasDiscount && (
          <>
            <del className="sf-compare-price">{money(activeCompareAt)}</del>
            <span className="sf-discount-tag">{discountPercent}% OFF</span>
          </>
        )}
      </div>

      <p className="sf-description">
        {product.description || "Quality everyday item from MarketHub."}
      </p>

      {variants.length > 0 && (
        <div className="sf-variants-block">
          <span className="sf-label">Select Option</span>
          <div className="sf-variant-chips">
            {variants.map((variant) => {
              const isSelected = selectedVariant?.sku === variant.sku;

              return (
                <button
                  type="button"
                  key={variant._id || variant.sku}
                  className={
                    isSelected
                      ? "sf-variant-chip is-selected"
                      : "sf-variant-chip"
                  }
                  onClick={() => onSelectVariant(variant)}
                >
                  {getVariantLabel(variant)} — {money(variant.price)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <p className={activeStock > 0 ? "sf-stock-in" : "sf-stock-out"}>
        {activeStock > 0
          ? `In Stock (${activeStock} available)`
          : "Currently Out of Stock"}
      </p>

      <div className="sf-purchase-row">
        <label className="sf-qty-label" htmlFor="pdp-quantity">
          Qty
          <input
            id="pdp-quantity"
            name="quantity"
            type="number"
            min="1"
            max={Math.max(1, activeStock)}
            value={quantity}
            disabled={activeStock <= 0}
            onChange={(e) =>
              onQuantityChange(
                Math.max(
                  1,
                  Math.min(activeStock || 1, Number(e.target.value) || 1),
                ),
              )
            }
          />
        </label>

        <button
          type="button"
          className="sf-btn sf-btn-primary sf-flex-btn"
          disabled={activeStock <= 0}
          onClick={onAddToCart}
        >
          <ShoppingCart size={17} aria-hidden="true" />
          Add to Cart
        </button>

        <button
          type="button"
          className={
            savedInWishlist ? "sf-btn sf-btn-saved" : "sf-btn sf-btn-secondary"
          }
          onClick={onToggleWishlist}
        >
          <Heart
            size={17}
            fill={savedInWishlist ? "currentColor" : "none"}
            aria-hidden="true"
          />
          {savedInWishlist ? "Saved" : "Wishlist"}
        </button>
      </div>

      <SubscribeBox
        productId={productRecordId}
        routeId={routeId}
        selectedVariant={selectedVariant}
        quantity={quantity}
        disabled={activeStock <= 0}
      />

      <PincodeChecker key={routeId} />
    </div>
  );
}
