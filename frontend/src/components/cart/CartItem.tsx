import { Link } from "react-router-dom";
import { Minus, Plus, Trash2 } from "lucide-react";
import type { CartItem as CartItemType } from "../../types";
import { getOptimizedImageUrl } from "../../utils/cloudinary";
import { getCartItemKey, money } from "../../utils/format";

export interface CartItemProps {
  item: CartItemType;
  onChangeQuantity?: (targetKey: string, delta: number) => void;
  onQuantityChange?: (targetKey: string, delta: number) => void;
  onRemove?: (targetKey: string) => void;
}

/**
 * Single cart item row with thumbnail, unit price, quantity stepper, and remove button.
 */
export default function CartItem({
  item,
  onChangeQuantity,
  onQuantityChange,
  onRemove,
}: CartItemProps) {
  if (!item) return null;

  const handleQuantity = onChangeQuantity || onQuantityChange;
  const itemId = item._id || item.id;
  const itemKey = getCartItemKey(item);
  const stockLimit = Number(item.stock ?? 99);
  const currentQty = Number(item.qty || 1);
  const reachedStockLimit = currentQty >= stockLimit;
  const itemTotal = Number(item.price || 0) * currentQty;
  const productSlug = item.slug || itemId;

  const imageUrl = getOptimizedImageUrl(item.image, {
    width: 140,
    height: 140,
    crop: "fill",
  });

  return (
    <article className="cart-item">
      <Link to={`/products/${productSlug}`} className="cart-item-thumb">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={item.name}
            width={76}
            height={76}
            loading="lazy"
          />
        ) : (
          <div className="cart-item-placeholder">No Image</div>
        )}
      </Link>

      <div className="cart-item-info">
        {item.category && (
          <span className="cart-item-cat">
            {item.category}
            {item.variantSku ? ` • ${item.variantSku}` : ""}
          </span>
        )}

        <h2 className="cart-item-title">
          <Link to={`/products/${productSlug}`}>{item.name}</Link>
        </h2>

        <p className="cart-item-unit">
          {money(item.price)} <span>/ unit</span>
        </p>
      </div>

      <div className="cart-item-controls">
        <div className="cart-item-actions">
          <div className="cart-qty-stepper">
            <button
              type="button"
              onClick={() => handleQuantity?.(itemKey, -1)}
              disabled={currentQty <= 1}
              aria-label={`Decrease quantity of ${item.name}`}
            >
              <Minus size={14} aria-hidden="true" />
            </button>
            <span>{currentQty}</span>
            <button
              type="button"
              onClick={() => {
                if (!reachedStockLimit) {
                  handleQuantity?.(itemKey, 1);
                }
              }}
              disabled={reachedStockLimit}
              aria-label={`Increase quantity of ${item.name}`}
            >
              <Plus size={14} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            className="cart-remove-btn"
            onClick={() => onRemove?.(itemKey)}
            aria-label={`Remove ${item.name} from cart`}
            title="Remove item"
          >
            <Trash2 size={15} aria-hidden="true" />
          </button>
        </div>

        <strong className="cart-item-total">{money(itemTotal)}</strong>
      </div>
    </article>
  );
}
