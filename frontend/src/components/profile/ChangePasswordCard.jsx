import { useState } from "react";
import { KeyRound } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import { changePassword } from "../../services/api";
import { getPasswordStrength } from "../../utils/passwordStrength";
import PasswordField from "../common/PasswordField";

/**
 * In-app password update form for authenticated users.
 */
export default function ChangePasswordCard({ userEmail = "" }) {
  const { showToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const strength = getPasswordStrength(newPassword);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    try {
      setBusy(true);
      const res = await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast(res?.message || "Password updated successfully.");
    } catch (err) {
      setError(err?.message || "Could not update password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="sf-card">
      <div className="sf-card-title">
        <KeyRound size={18} aria-hidden="true" />
        <h2>Security &amp; Password</h2>
      </div>

      <form className="sf-form" onSubmit={handleSubmit}>
        <input
          type="email"
          name="username"
          autoComplete="username"
          value={userEmail}
          readOnly
          hidden
          aria-hidden="true"
          tabIndex={-1}
        />

        <PasswordField
          id="current-password"
          name="currentPassword"
          label="Current Password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required={false}
          placeholder="Leave blank if signed up with Google"
          disabled={busy}
        />

        <PasswordField
          id="profile-new-password"
          name="newPassword"
          label="New Password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Minimum 8 characters"
          disabled={busy}
        />

        {strength.level !== "empty" && (
          <small className="sf-muted">Strength: {strength.label}</small>
        )}

        <PasswordField
          id="profile-confirm-password"
          name="confirmPassword"
          label="Confirm New Password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter new password"
          disabled={busy}
        />

        {error && (
          <p role="alert" className="sf-alert">
            {error}
          </p>
        )}

        <button type="submit" className="sf-btn sf-btn-primary" disabled={busy}>
          {busy ? "Updating..." : "Update Password"}
        </button>
      </form>
    </section>
  );
}
