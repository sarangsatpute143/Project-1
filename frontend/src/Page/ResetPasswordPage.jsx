import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import PasswordField from "../components/common/PasswordField";
import usePageTitle from "../hooks/usePageTitle";
import { resetPassword } from "../services/api";
import "../css/LoginPage.css";

/**
 * Completes the email-based password reset flow (/reset-password?token=...).
 */
export default function ResetPasswordPage() {
  usePageTitle("Reset Password");
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get("token") || "";

  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!token.trim()) {
      setError("Missing password reset token. Open the link from your email.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setBusy(true);
      const res = await resetPassword(token.trim(), newPassword);
      setSuccess(
        res?.message ||
          "Your password has been reset successfully. You can now sign in.",
      );
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err?.message || "Invalid or expired password reset link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <Link className="login-back-link" to="/login">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Sign In
        </Link>

        <h1 className="login-card-title">Reset Password</h1>
        <p className="login-card-subtitle">
          Choose a new password for your MarketHub account.
        </p>

        {success ? (
          <div className="login-success">
            <CheckCircle2 size={18} aria-hidden="true" />
            <div>
              <p>{success}</p>
              <Link className="login-forgot-link" to="/login">
                Continue to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <form className="login-form" onSubmit={handleSubmit}>
            {!initialToken && (
              <label className="login-field" htmlFor="reset-token">
                <span>Reset Token</span>
                <input
                  id="reset-token"
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste reset token from your email"
                  required
                  disabled={busy}
                />
              </label>
            )}

            <PasswordField
              id="new-password"
              name="newPassword"
              label="New Password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={busy}
            />

            <PasswordField
              id="confirm-password"
              name="confirmPassword"
              label="Confirm Password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              disabled={busy}
            />

            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}

            <button className="login-submit-btn" type="submit" disabled={busy}>
              {busy ? "Resetting..." : "Update Password"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
