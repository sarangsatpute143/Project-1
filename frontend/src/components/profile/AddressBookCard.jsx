import { useState } from "react";
import { MapPin, Plus, Star, Trash2 } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import {
  addSavedAddress,
  deleteSavedAddress,
  updateSavedAddress,
} from "../../services/api";

const EMPTY_ADDRESS = {
  label: "Home",
  fullName: "",
  phone: "",
  address: "",
  city: "",
  state: "MH",
  pincode: "",
  isDefault: false,
};

/**
 * Manages the user's saved delivery addresses (add, promote default, delete).
 */
export default function AddressBookCard({ user, onUserUpdated }) {
  const { showToast } = useToast();
  const addresses = Array.isArray(user?.addresses) ? user.addresses : [];

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(() => ({
    ...EMPTY_ADDRESS,
    fullName: user?.name || "",
    phone: user?.phone || "",
  }));
  const [busy, setBusy] = useState(false);

  async function handleAddAddress(event) {
    event.preventDefault();

    try {
      setBusy(true);
      const res = await addSavedAddress({
        ...form,
        label: form.label.trim() || "Home",
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
      });
      if (res?.user) onUserUpdated?.(res.user);
      setForm({
        ...EMPTY_ADDRESS,
        fullName: user?.name || "",
        phone: user?.phone || "",
      });
      setShowForm(false);
      showToast(res?.message || "Address saved.");
    } catch (err) {
      showToast(err?.message || "Could not save address.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSetDefault(addressId) {
    try {
      setBusy(true);
      const res = await updateSavedAddress(addressId, { isDefault: true });
      if (res?.user) onUserUpdated?.(res.user);
      showToast("Default address updated.");
    } catch (err) {
      showToast(err?.message || "Could not update default address.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(addressId) {
    try {
      setBusy(true);
      const res = await deleteSavedAddress(addressId);
      if (res?.user) onUserUpdated?.(res.user);
      showToast("Address removed.");
    } catch (err) {
      showToast(err?.message || "Could not remove address.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="sf-card">
      <div className="sf-section-head">
        <div className="sf-card-title" style={{ marginBottom: 0 }}>
          <MapPin size={18} aria-hidden="true" />
          <h2>Saved Address Book</h2>
        </div>

        <button
          type="button"
          className="sf-btn sf-btn-secondary"
          onClick={() => setShowForm((open) => !open)}
          disabled={busy}
        >
          <Plus size={15} aria-hidden="true" />
          {showForm ? "Cancel" : "Add Address"}
        </button>
      </div>

      {showForm && (
        <form className="sf-form" style={{ marginTop: 14 }} onSubmit={handleAddAddress}>
          <div className="sf-two-col">
            <label htmlFor="address-label">
              Label
              <input
                id="address-label"
                name="label"
                type="text"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                placeholder="Home, Work..."
                required
                disabled={busy}
              />
            </label>
            <label htmlFor="address-full-name">
              Recipient Name
              <input
                id="address-full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
                disabled={busy}
              />
            </label>
          </div>

          <div className="sf-two-col">
            <label htmlFor="address-phone">
              Phone Number
              <input
                id="address-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
                disabled={busy}
              />
            </label>
            <label htmlFor="address-pincode">
              6-Digit Pincode
              <input
                id="address-pincode"
                name="pincode"
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                required
                disabled={busy}
              />
            </label>
          </div>

          <label htmlFor="address-street">
            Street Address
            <input
              id="address-street"
              name="address"
              type="text"
              autoComplete="street-address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="House / Flat, Street, Landmark"
              required
              disabled={busy}
            />
          </label>

          <div className="sf-two-col">
            <label htmlFor="address-city">
              City
              <input
                id="address-city"
                name="city"
                type="text"
                autoComplete="address-level2"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                required
                disabled={busy}
              />
            </label>
            <label htmlFor="address-state">
              State
              <input
                id="address-state"
                name="state"
                type="text"
                autoComplete="address-level1"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                required
                disabled={busy}
              />
            </label>
          </div>

          <label htmlFor="address-default" className="sf-filter-checkbox">
            <input
              id="address-default"
              name="isDefault"
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) =>
                setForm({ ...form, isDefault: e.target.checked })
              }
              disabled={busy}
            />
            <span>Make this my default delivery address</span>
          </label>

          <button type="submit" className="sf-btn sf-btn-primary" disabled={busy}>
            {busy ? "Saving..." : "Save Address"}
          </button>
        </form>
      )}

      {addresses.length === 0 ? (
        <p className="sf-muted" style={{ marginTop: 14 }}>
          No saved addresses yet. Add one for 1-click checkout.
        </p>
      ) : (
        <ul className="sf-list" style={{ marginTop: 14 }}>
          {addresses.map((addr) => (
            <li key={addr._id} className="sf-list-item">
              <div>
                <strong>
                  {addr.label} {addr.isDefault && "(Default)"}
                </strong>
                <small className="sf-muted">
                  {addr.fullName} • {addr.phone}
                </small>
                <small className="sf-muted">
                  {addr.address}, {addr.city}, {addr.state} — {addr.pincode}
                </small>
              </div>

              <div className="sf-actions-row" style={{ marginTop: 0 }}>
                {!addr.isDefault && (
                  <button
                    type="button"
                    className="sf-btn sf-btn-secondary"
                    disabled={busy}
                    onClick={() => handleSetDefault(addr._id)}
                  >
                    <Star size={14} aria-hidden="true" />
                    Set Default
                  </button>
                )}
                <button
                  type="button"
                  className="sf-btn sf-btn-danger"
                  disabled={busy}
                  aria-label={`Delete ${addr.label} address`}
                  onClick={() => handleDelete(addr._id)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
