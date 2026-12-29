import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { ArrowRight, ShoppingBag, ShoppingCart, Truck, X } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useToast } from "../../context/ToastContext";
import useEscapeKey from "../../hooks/useEscapeKey";
import useFocusTrap from "../../hooks/useFocusTrap";
import { calculateDelivery, getCartItemKey, money } from "../../utils/format";
import "../../css/CartCheckout.css";
import CartItem from "./CartItem";

const FREE_DELIVERY_THRESHOLD = 999;

/**
 * Slide-over quick shopping cart drawer accessible from the header and reorder actions.
 */
export default function CartDrawer() {
  const {
    items,
    count,
    subtotal,
    drawerOpen,
    closeDrawer,
    changeQuantity,
    removeItem,
  } = useCart();
  const { showToast } = useToast();
  const drawerRef = useRef<HTMLElement | null>(null);

  useEscapeKey(drawerOpen, closeDrawer);
  useFocusTrap(drawerOpen, drawerRef);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [drawerOpen]);

  if (!drawerOpen) return null;

  const delivery = calculateDelivery(subtotal);
  const hasFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;

  function handleRemove(itemKey: string) {
    const target = items.find((i) => getCartItemKey(i) === itemKey);
    removeItem(itemKey);
    if (target) {
      showToast(`${target.name} removed from cart.`);
    }
  }

  const drawerNode = (
    <div className="cart-drawer-overlay" onClick={closeDrawer}>
      <aside
        ref={drawerRef}
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart drawer"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cart-drawer-head">
          <div className="cart-drawer-title">
            <ShoppingCart size={20} aria-hidden="true" />
            <h2>
              Your Cart ({count} {count === 1 ? "item" : "items"})
            </h2>
          </div>

          <button
            type="button"
            className="cart-drawer-close"
            onClick={closeDrawer}
            aria-label="Close cart drawer"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="cart-drawer-empty">
            <ShoppingBag size={40} aria-hidden="true" />
            <h3>Your cart is empty</h3>
            <p>Add items from our storefront to check out quickly.</p>
            <Link
              to="/products"
              className="summary-cta-btn"
              onClick={closeDrawer}
            >
              Browse Catalog
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <>
            <div
              className={`cart-drawer-delivery${hasFreeDelivery ? " is-free" : ""}`}
            >
              <Truck size={16} aria-hidden="true" />
              <span>
                {hasFreeDelivery
                  ? "Unlocked FREE standard delivery!"
                  : `Add ${money(FREE_DELIVERY_THRESHOLD - subtotal)} more for FREE delivery`}
              </span>
            </div>

            <div className="cart-drawer-body">
              {items.map((item) => (
                <CartItem
                  key={getCartItemKey(item)}
                  item={item}
                  onChangeQuantity={changeQuantity}
                  onRemove={handleRemove}
                />
              ))}
            </div>

            <div className="cart-drawer-foot">
              <div className="cart-drawer-totals">
                <div>
                  <span>Subtotal</span>
                  <strong>{money(subtotal)}</strong>
                </div>
                <div>
                  <span>Delivery</span>
                  <strong>{delivery === 0 ? "FREE" : money(delivery)}</strong>
                </div>
              </div>

              <div className="cart-drawer-actions">
                <Link
                  to="/cart"
                  className="checkout-secondary-btn"
                  onClick={closeDrawer}
                >
                  View Full Cart
                </Link>
                <Link
                  to="/checkout"
                  className="summary-cta-btn"
                  onClick={closeDrawer}
                >
                  Checkout
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );

  return typeof document !== "undefined"
    ? createPortal(drawerNode, document.body)
    : drawerNode;
}
