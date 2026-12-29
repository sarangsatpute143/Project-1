import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Truck,
} from "lucide-react";
import CartEmptyState from "../components/cart/CartEmptyState";
import CartItem from "../components/cart/CartItem";
import OrderSummary from "../components/cart/OrderSummary";
import ConfirmModal from "../components/common/ConfirmModal";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import usePageTitle from "../hooks/usePageTitle";
import { getCartItemKey } from "../utils/format";
import "../css/CartCheckout.css";
import "../css/OrdersProfile.css";

/**
 * Shopping Cart page showing cart items, free-delivery tracker, and order summary.
 */
export default function CartPage() {
  usePageTitle("Shopping Cart");
  const { items, count, syncError, changeQuantity, removeItem, clearCart } =
    useCart();
  const { showToast } = useToast();
  const [clearModalOpen, setClearModalOpen] = useState(false);

  function handleRemoveItem(itemKey: string) {
    const itemToRemove = items.find((i) => getCartItemKey(i) === itemKey);
    removeItem(itemKey);
    if (itemToRemove) {
      showToast(`${itemToRemove.name} removed from your cart.`);
    }
  }

  function confirmClearCart() {
    clearCart();
    setClearModalOpen(false);
    showToast("Cart has been cleared.");
  }

  if (!items || items.length === 0) {
    return <CartEmptyState />;
  }

  return (
    <main className="cart-page">
      <div className="cart-top-nav">
        <Link to="/products" className="cart-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          Continue Shopping
        </Link>
      </div>

      <header className="cart-header">
        <div>
          <span className="cart-eyebrow">Review Your Items</span>
          <h1>
            Shopping Cart{" "}
            <span className="cart-count-muted">
              ({count} {count === 1 ? "item" : "items"})
            </span>
          </h1>
        </div>

        <button
          type="button"
          className="cart-clear-btn"
          onClick={() => setClearModalOpen(true)}
        >
          <Trash2 size={15} aria-hidden="true" />
          Clear Cart
        </button>
      </header>

      {syncError && (
        <p role="alert" className="checkout-error">
          {syncError}
        </p>
      )}

      <div className="cart-layout">
        <section className="cart-items-card" aria-label="Cart items">
          {items.map((item) => (
            <CartItem
              key={getCartItemKey(item)}
              item={item}
              onChangeQuantity={changeQuantity}
              onRemove={handleRemoveItem}
            />
          ))}

          <div className="cart-perks">
            <div className="cart-perk-item">
              <Truck size={16} aria-hidden="true" />
              <span>Fast Doorstep Delivery</span>
            </div>
            <div className="cart-perk-item">
              <RotateCcw size={16} aria-hidden="true" />
              <span>Easy 7-Day Returns</span>
            </div>
            <div className="cart-perk-item">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>100% Genuine Products</span>
            </div>
          </div>
        </section>

        <aside className="cart-summary-aside">
          <OrderSummary items={items} />
        </aside>
      </div>

      <ConfirmModal
        isOpen={clearModalOpen}
        title="Clear Shopping Cart"
        message="Are you sure you want to remove all items from your cart?"
        confirmLabel="Clear Cart"
        onConfirm={confirmClearCart}
        onCancel={() => setClearModalOpen(false)}
      />
    </main>
  );
}
