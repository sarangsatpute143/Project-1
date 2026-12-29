import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Lock, Mail, ShieldCheck, ShoppingCart } from "lucide-react";
import GoogleSignInButton from "../components/common/GoogleSignInButton";
import PasswordField from "../components/common/PasswordField";
import { useAuth } from "../context/AuthContext";
import usePageTitle from "../hooks/usePageTitle";
import {
  getPostAuthDestination,
  getSafeRedirectPath,
} from "../utils/authRedirect";
import "../css/LoginPage.css";

/**
 * MarketHub Login:
 * 1. Email & password login (customers and administrators)
 * 2. Show / hide password toggle
 * 3. Forgot password (email-based password reset)
 * 4. Google Sign-in for customers
 * 5. Role-based authentication verified by backend authorization
 */
export default function LoginPage() {
  usePageTitle("Sign In");
  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const { user, login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = getSafeRedirectPath(location);

  useEffect(() => {
    if (user) {
      navigate(getPostAuthDestination(user, redirectTo), { replace: true });
    }
  }, [user, navigate, redirectTo]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  // 1. Email & password authentication (customers & administrators)
  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const loggedInUser = await login(form.email.trim(), form.password);
      navigate(getPostAuthDestination(loggedInUser, redirectTo), {
        replace: true,
      });
    } catch (err) {
      setError(
        err?.message || "Could not sign in. Check your details and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  // 4. Google Sign-in handler
  async function handleGoogleCredential(credential) {
    setBusy(true);
    setError("");

    try {
      const loggedInUser = await loginWithGoogle(credential);
      navigate(getPostAuthDestination(loggedInUser, redirectTo), {
        replace: true,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        {/* MarketHub Brand Header */}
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

        <h1 className="login-card-title">Welcome back</h1>
        <p className="login-card-subtitle">Pick up right where you left off.</p>

        <form className="login-form" onSubmit={handleSubmit}>
          <label className="login-field" htmlFor="login-email">
            <span>Email address</span>
            <div className="login-input-wrap">
              <span className="login-input-icon" aria-hidden="true">
                <Mail size={17} />
              </span>
              <input
                id="login-email"
                name="email"
                type="email"
                className="has-left-icon"
                autoComplete="email"
                disabled={busy}
                value={form.email}
                onChange={handleChange}
                required
                placeholder="you@example.com"
              />
            </div>
          </label>

          {/* 2. Password with Show / Hide toggle */}
          <PasswordField
            id="login-password"
            label="Password"
            value={form.password}
            onChange={handleChange}
            disabled={busy}
            leftIcon={<Lock size={17} />}
          />

          {/* 3. Forgot password link */}
          <div className="login-links-row">
            <Link className="login-forgot-link" to="/forgot-password">
              Forgot password?
            </Link>
          </div>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button className="login-submit-btn" type="submit" disabled={busy}>
            {busy ? "Signing in..." : "Sign in"}
          </button>
        </form>

        {/* 4. Google Sign-in */}
        <GoogleSignInButton
          disabled={busy}
          onCredential={handleGoogleCredential}
          onError={(message) => setError(message)}
        />

        <p className="login-switch">
          New to MarketHub? <Link to="/register">Create an account</Link>
        </p>

        {/* 5. Role-based security notice */}
        <small className="login-role-note">
          <ShieldCheck
            size={16}
            className="login-shield-icon"
            aria-hidden="true"
          />
          Your details are protected.
        </small>
      </section>
    </main>
  );
}
