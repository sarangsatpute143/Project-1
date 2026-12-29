import { useState } from "react";
import { User } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import { updateProfile } from "../../services/api";

/**
 * Edits the customer's display name and phone number.
 */
export default function ProfileDetailsCard({ user, onProfileSaved }) {
  const { showToast } = useToast();
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setSaving(true);
      const res = await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
      });
      await onProfileSaved?.(res?.user || null);
      showToast(res?.message || "Profile updated.");
    } catch (err) {
      showToast(err?.message || "Could not update profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="sf-card">
      <div className="sf-card-title">
        <User size={18} aria-hidden="true" />
        <h2>Profile Information</h2>
      </div>

      <form className="sf-form" onSubmit={handleSubmit}>
        <label htmlFor="profile-email">
          Email
          <input
            id="profile-email"
            name="email"
            type="email"
            autoComplete="email"
            value={user?.email || ""}
            disabled
          />
        </label>

        <label htmlFor="profile-name">
          Full Name
          <input
            id="profile-name"
            name="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            disabled={saving}
          />
        </label>

        <label htmlFor="profile-phone">
          Phone Number
          <input
            id="profile-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 9876543210"
            disabled={saving}
          />
        </label>

        <p className="sf-muted">
          Account role: <code>{user?.role || "customer"}</code>
        </p>

        <button type="submit" className="sf-btn sf-btn-primary" disabled={saving}>
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </section>
  );
}
