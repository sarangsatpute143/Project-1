import type { ChangeEvent } from "react";
import type { CheckoutFormState } from "../../hooks/useCheckoutFlow";
import type { SavedAddress, ShippingRate } from "../../types";
import AddressAutocomplete from "./AddressAutocomplete";

export interface CheckoutAddressSectionProps {
  form: Pick<CheckoutFormState, "address" | "city" | "state" | "pincode">;
  updateField: (event: ChangeEvent<HTMLInputElement>) => void;
  updateAddress: (address: string) => void;
  busy?: boolean;
  savedAddresses?: SavedAddress[];
  onSelectSavedAddress?: (address: SavedAddress) => void;
  checkShipping: () => void;
  shippingBusy?: boolean;
  shippingMessage?: string;
  shippingRates?: ShippingRate[];
  selectedRateId?: string;
  onSelectRate?: (rate: ShippingRate) => void;
}

/**
 * Checkout Section 2: Saved address pills, delivery address fields, and selectable Shippo rates.
 */
export default function CheckoutAddressSection({
  form,
  updateField,
  updateAddress,
  busy = false,
  savedAddresses = [],
  onSelectSavedAddress,
  checkShipping,
  shippingBusy = false,
  shippingMessage = "",
  shippingRates = [],
  selectedRateId = "",
  onSelectRate,
}: CheckoutAddressSectionProps) {
  return (
    <section className="checkout-section">
      <h2>02 — Delivery address</h2>
      <p className="checkout-section-desc">
        Where should we bring your order?
      </p>

      {savedAddresses.length > 0 && onSelectSavedAddress && (
        <div
          className="checkout-saved-addresses"
          role="group"
          aria-label="Saved addresses"
        >
          {savedAddresses.map((addr) => (
            <button
              type="button"
              key={addr._id || `${addr.label}-${addr.pincode}`}
              className="checkout-secondary-btn checkout-saved-pill"
              disabled={busy}
              onClick={() => onSelectSavedAddress(addr)}
            >
              <strong>{addr.label}</strong>: {addr.city} ({addr.pincode})
            </button>
          ))}
        </div>
      )}

      <div className="checkout-fields">
        <label htmlFor="checkout-address">
          House / Street / Area
          <AddressAutocomplete
            id="checkout-address"
            value={form.address}
            onChange={updateAddress}
            disabled={busy}
          />
        </label>

        <div className="checkout-grid-2">
          <label htmlFor="checkout-city">
            City
            <input
              id="checkout-city"
              name="city"
              autoComplete="address-level2"
              value={form.city}
              onChange={updateField}
              required
              disabled={busy}
              placeholder="City"
            />
          </label>

          <label htmlFor="checkout-state">
            State
            <input
              id="checkout-state"
              name="state"
              autoComplete="address-level1"
              value={form.state}
              onChange={updateField}
              required
              disabled={busy}
              placeholder="State"
            />
          </label>
        </div>

        <label htmlFor="checkout-pincode">
          PIN code
          <input
            id="checkout-pincode"
            name="pincode"
            inputMode="numeric"
            autoComplete="postal-code"
            pattern="[0-9]{6}"
            value={form.pincode}
            onChange={updateField}
            required
            disabled={busy}
            placeholder="6-digit PIN"
          />
        </label>

        <div>
          <button
            type="button"
            className="checkout-secondary-btn"
            onClick={checkShipping}
            disabled={
              shippingBusy ||
              !form.address.trim() ||
              !form.city.trim() ||
              !form.pincode.trim()
            }
          >
            {shippingBusy
              ? "Checking estimates..."
              : "Check Shippo delivery estimates"}
          </button>
        </div>

        {shippingMessage && (
          <small className="checkout-hint">{shippingMessage}</small>
        )}

        {shippingRates.length > 0 && (
          <small className="checkout-hint">
            Selected courier is saved as your delivery preference. Store
            delivery remains <strong>₹49</strong> (or <strong>FREE</strong> on
            orders ₹999+).
          </small>
        )}

        {shippingRates.map((rate) => {
          const isSelected = selectedRateId === rate.id;
          return (
            <label
              key={rate.id}
              className={`checkout-rate-card${isSelected ? " is-selected" : ""}`}
            >
              <span className="checkout-rate-main">
                {onSelectRate && (
                  <input
                    type="radio"
                    name="shippingRate"
                    checked={isSelected}
                    onChange={() => onSelectRate(rate)}
                    disabled={busy}
                  />
                )}
                <span>
                  <strong>{rate.provider}</strong>{" "}
                  <small className="checkout-hint">
                    {rate.service}
                    {rate.estimatedDays ? ` (${rate.estimatedDays} days)` : ""}
                  </small>
                </span>
              </span>
              <strong>
                {rate.amount} {rate.currency}
              </strong>
            </label>
          );
        })}
      </div>
    </section>
  );
}
