import { ShoppingCart } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { money } from "../../utils/format";

/**
 * Header shopping cart button showing item count, subtotal, and opening the quick CartDrawer.
 */
export default function CartLinkBadge() {
  const { count, subtotal, drawerOpen, openDrawer } = useCart();

  return (
    <div>
      <button
        type="button"
        className="cart-button"
        onClick={openDrawer}
        aria-haspopup="dialog"
        aria-expanded={drawerOpen}
        aria-label={
          count > 0
            ? `Open cart, ${count} ${count === 1 ? "item" : "items"}, ${money(subtotal)}`
            : "Open shopping cart"
        }
      >
        <div className="cart-icon-wrapper">
          <ShoppingCart size={20} aria-hidden="true" />
          {count > 0 && <span className="cart-badge">{count}</span>}
        </div>
        {count > 0 ? (
          <span className="cart-meta">
            <span className="cart-count">
              {count} {count === 1 ? "item" : "items"}
            </span>
            <span className="cart-total">{money(subtotal)}</span>
          </span>
        ) : (
          <span className="cart-text">My Cart</span>
        )}
      </button>
    </div>
  );
}
