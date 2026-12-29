import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import usePageTitle from "../hooks/usePageTitle";
import { forgotPassword } from "../services/api";
import "../css/ForgotPassword.css";

/**
 * Password recovery page sending a password reset link to the user's email.
 */
export default function ForgotPassword() {
  usePageTitle("Forgot Password");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const response = await forgotPassword(email.trim());
      setSuccess(
        response?.message ||
          "If an account exists with this email, a reset link has been sent. Please check your inbox.",
      );
    } catch (err) {
      setError(
        err?.message ||
          "Could not send reset link. Please check your email and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="forgot-page">
      <section className="forgot-card">
        <Link className="forgot-back-link" to="/login">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Sign In
        </Link>

        <div className="forgot-header">
          <span className="forgot-icon-badge" aria-hidden="true">
            <Mail size={24} />
          </span>
          <h1 className="forgot-title">Forgot Password</h1>
          <p className="forgot-subtitle">
            Enter your registered email address and we will send you a password
            reset link.
          </p>
        </div>

        {error && (
          <p className="forgot-error" role="alert">
            {error}
          </p>
        )}

        {success && (
          <div className="forgot-success">
            <CheckCircle2 size={18} aria-hidden="true" />
            <div>
              <p>{success}</p>
              <Link to="/reset-password" className="forgot-back-link">
                Already have a reset token? Enter it here
              </Link>
            </div>
          </div>
        )}

        <form className="forgot-form" onSubmit={handleSubmit}>
          <label className="forgot-field" htmlFor="reset-email">
            <span>Email address</span>
            <input
              id="reset-email"
              type="email"
              name="email"
              autoComplete="email"
              required
              disabled={busy}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <button className="forgot-submit-btn" type="submit" disabled={busy}>
            {busy ? "Sending link..." : "Send Reset Link"}
          </button>
        </form>
      </section>
    </main>
  );
}
