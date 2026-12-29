import { Link } from "react-router-dom";
import { ShoppingCart, Trash2 } from "lucide-react";
import { getOptimizedImageUrl } from "../../utils/cloudinary";
import { money } from "../../utils/format";
import ProductImage from "./ProductImage";

/**
 * Single saved wishlist item card with Move-to-Cart and Remove buttons.
 */
export default function WishlistItemCard({
  product,
  onMoveToCart,
  onRemove,
}) {
  const id = String(product._id ?? product.id);
  const outOfStock = Number(product.stock ?? 0) <= 0;

  return (
    <article className="sf-card sf-wishlist-card">
      <Link to={`/products/${id}`} className="sf-wishlist-thumb">
        <ProductImage
          src={getOptimizedImageUrl(product.image, {
            width: 400,
            height: 300,
            crop: "fill",
          })}
          alt={product.name}
        />
      </Link>

      <div className="sf-wishlist-body">
        <small className="sf-muted">{product.category}</small>
        <Link to={`/products/${id}`} className="sf-wishlist-title">
          {product.name}
        </Link>
        <strong>{money(product.price)}</strong>
      </div>

      <div className="sf-actions-row">
        <button
          type="button"
          className="sf-btn sf-btn-primary sf-flex-btn"
          disabled={outOfStock}
          onClick={() => onMoveToCart(product)}
        >
          <ShoppingCart size={15} aria-hidden="true" />
          {outOfStock ? "Out of Stock" : "Move to Cart"}
        </button>

        <button
          type="button"
          className="sf-btn sf-btn-secondary"
          aria-label={`Remove ${product.name} from wishlist`}
          onClick={() => onRemove(id)}
        >
          <Trash2 size={15} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
