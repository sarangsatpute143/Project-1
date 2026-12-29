import { ShoppingCart } from "lucide-react";

/**
 * Shared MarketHub logo header displayed inside auth cards.
 */
export default function AuthBrandHeader() {
  return (
    <div className="login-brand">
      <span className="login-brand-icon" aria-hidden="true">
        <ShoppingCart size={26} strokeWidth={2.3} />
      </span>
      <div>
        <div className="login-brand-name">
          Market<span>Hub</span>
        </div>
        <p className="login-brand-tag">Your everyday store</p>
      </div>
    </div>
  );
}
