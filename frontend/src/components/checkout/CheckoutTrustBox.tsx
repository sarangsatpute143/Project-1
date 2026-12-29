import { Award, ShieldCheck, Truck } from "lucide-react";
import type { User } from "../../types";
import { money } from "../../utils/format";

export interface CheckoutTrustBoxProps {
  user: User | null;
  total: number;
  walletPoints?: number | null;
}

/**
 * Sidebar trust box highlighting free-delivery threshold, encryption, and loyalty points.
 */
export default function CheckoutTrustBox({
  user,
  total,
  walletPoints = 0,
}: CheckoutTrustBoxProps) {
  return (
    <div className="checkout-trust-box">
      <div className="checkout-trust-row">
        <Truck size={16} color="#0c831f" aria-hidden="true" />
        <span>Free delivery on orders over {money(999)}</span>
      </div>
      <div className="checkout-trust-row">
        <ShieldCheck size={16} color="#16a34a" aria-hidden="true" />
        <span>100% Encrypted &amp; Safe Checkout</span>
      </div>
      {user && (
        <div className="checkout-trust-row">
          <Award size={16} color="#2563eb" aria-hidden="true" />
          <span>
            Earn +{Math.floor(total / 100)} loyalty pts on this order
            {walletPoints !== null && walletPoints !== undefined
              ? ` (Balance: ${walletPoints} pts)`
              : ""}
          </span>
        </div>
      )}
    </div>
  );
}
