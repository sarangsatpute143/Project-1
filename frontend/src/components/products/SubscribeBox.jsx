import { useState } from "react";
import { Link } from "react-router-dom";
import { Repeat } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { createSubscription } from "../../services/api";

const FREQUENCIES = [
  { value: "WEEKLY", label: "Every Week" },
  { value: "BIWEEKLY", label: "Every 2 Weeks" },
  { value: "MONTHLY", label: "Every Month" },
  { value: "DAILY", label: "Every Day" },
];

function getSavedLocationAddress(user) {
  try {
    const saved = JSON.parse(localStorage.getItem("user_location") || "null");
    if (saved) {
      return {
        fullName: user?.name || "MarketHub Customer",
        address: saved.fullAddress || "Saved delivery area",
        city: saved.city || "Nagpur",
        state: saved.state || "MH",
        postalCode: saved.pincode || "440001",
        phone: user?.phone || "9876543210",
      };
    }
  } catch {
    // ignore storage read errors
  }
  return null;
}

function resolveDefaultAddressId(addresses = []) {
  if (!Array.isArray(addresses) || addresses.length === 0) return "";
  const preferred = addresses.find((addr) => addr.isDefault) || addresses[0];
  return String(preferred._id || `${preferred.label}-${preferred.pincode}`);
}

/**
 * Allows signed-in customers to subscribe to recurring product deliveries
 * using one of their saved addresses or their saved header location.
 */
export default function SubscribeBox({
  productId,
  routeId,
  selectedVariant = null,
  quantity = 1,
  disabled = false,
}) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const savedAddresses = Array.isArray(user?.addresses) ? user.addresses : [];
  const [frequency, setFrequency] = useState("MONTHLY");
  const [selectedAddressId, setSelectedAddressId] = useState(() =>
    resolveDefaultAddressId(savedAddresses),
  );
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(false);

  const activeAddress =
    savedAddresses.find(
      (addr) =>
        String(addr._id || `${addr.label}-${addr.pincode}`) ===
        selectedAddressId,
    ) ||
    savedAddresses[0] ||
    null;

  async function handleSubscribe() {
    if (!productId || disabled) return;

    try {
      setBusy(true);
      const deliveryAddress = activeAddress
        ? {
            fullName: activeAddress.fullName || user?.name || "MarketHub Customer",
            address: activeAddress.address,
            city: activeAddress.city,
            state: activeAddress.state,
            postalCode: activeAddress.pincode,
            phone: activeAddress.phone || user?.phone || "9876543210",
          }
        : getSavedLocationAddress(user);

      await createSubscription({
        productId,
        ...(selectedVariant?.sku ? { variantSku: selectedVariant.sku } : {}),
        quantity,
        frequency,
        ...(deliveryAddress ? { deliveryAddress } : {}),
        paymentMethod: "COD",
      });

      setCreated(true);
      showToast("Recurring delivery subscription created!");
    } catch (err) {
      showToast(err?.message || "Could not create subscription.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sf-subscribe-box">
      <div className="sf-subscribe-head">
        <Repeat size={16} aria-hidden="true" />
        <strong>Auto-Deliver (Recurring Subscription)</strong>
      </div>

      {!isAuthenticated ? (
        <p className="sf-muted">
          <Link to={`/login?redirect=/products/${encodeURIComponent(routeId)}`}>
            Sign in
          </Link>{" "}
          to set up automatic repeat deliveries.
        </p>
      ) : created ? (
        <p className="sf-ok">
          Subscription active!{" "}
          <Link to="/orders">Manage in Orders &amp; Subscriptions</Link>
        </p>
      ) : (
        <>
          {savedAddresses.length > 0 && (
            <label htmlFor="subscribe-address">
              Delivery Address
              <select
                id="subscribe-address"
                name="deliveryAddress"
                value={selectedAddressId || resolveDefaultAddressId(savedAddresses)}
                onChange={(e) => setSelectedAddressId(e.target.value)}
                aria-label="Subscription delivery address"
                disabled={busy || disabled}
              >
                {savedAddresses.map((addr) => {
                  const addrId = String(
                    addr._id || `${addr.label}-${addr.pincode}`,
                  );
                  return (
                    <option key={addrId} value={addrId}>
                      {addr.label}: {addr.city} ({addr.pincode})
                    </option>
                  );
                })}
              </select>
            </label>
          )}

          <div className="sf-subscribe-controls">
            <select
              id="subscribe-frequency"
              name="frequency"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              aria-label="Subscription frequency"
              disabled={busy || disabled}
            >
              {FREQUENCIES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="sf-btn sf-btn-secondary"
              disabled={busy || disabled}
              onClick={handleSubscribe}
            >
              {busy ? "Creating..." : "Subscribe"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
