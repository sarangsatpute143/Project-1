import { Link } from "react-router-dom";
import { Lock, Mail, Phone, ShieldCheck, Smartphone, User } from "lucide-react";
import { getPasswordStrength } from "../../utils/passwordStrength";
import GoogleSignInButton from "../common/GoogleSignInButton";
import PasswordField from "../common/PasswordField";
import AuthBrandHeader from "./AuthBrandHeader";

/**
 * Registration Stage 1: Collects account details, verification method, password, and terms acceptance.
 */
export default function RegisterFormStep({
  method,
  onMethodSwitch,
  name,
  setName,
  email,
  setEmail,
  phone,
  setPhone,
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  acceptedTerms,
  setAcceptedTerms,
  busy,
  error,
  onSubmit,
  onGoogleSignUp,
  onGoogleError,
}) {
  const strength = getPasswordStrength(password);

  return (
    <main className="login-page">
      <section className="login-card reg-card">
        <AuthBrandHeader />

        <h1 className="login-card-title">Create an account</h1>
        <p className="login-card-subtitle">
          Choose your preferred verification method.
        </p>

        {/* Verification Method Switcher */}
        <div
          className="reg-method-tabs"
          role="group"
          aria-label="Verification method"
        >
          <button
            type="button"
            className="reg-method-tab"
            aria-pressed={method === "email"}
            disabled={busy}
            onClick={() => onMethodSwitch("email")}
          >
            <Mail size={16} aria-hidden="true" />
            <span>Verify with Email</span>
          </button>

          <button
            type="button"
            className="reg-method-tab"
            aria-pressed={method === "mobile"}
            disabled={busy}
            onClick={() => onMethodSwitch("mobile")}
          >
            <Smartphone size={16} aria-hidden="true" />
            <span>Verify with Mobile (SMS OTP)</span>
          </button>
        </div>

        <form className="login-form" onSubmit={onSubmit}>
          <label className="login-field" htmlFor="reg-name">
            <span>Full Name</span>
            <div className="login-input-wrap">
              <span className="login-input-icon" aria-hidden="true">
                <User size={17} />
              </span>
              <input
                id="reg-name"
                type="text"
                className="has-left-icon"
                autoComplete="name"
                required
                disabled={busy}
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          </label>

          <label className="login-field" htmlFor="reg-email">
            <span>Email address</span>
            <div className="login-input-wrap">
              <span className="login-input-icon" aria-hidden="true">
                <Mail size={17} />
              </span>
              <input
                id="reg-email"
                type="email"
                className="has-left-icon"
                autoComplete="email"
                required
                disabled={busy}
                placeholder="john@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </label>

          {method === "mobile" && (
            <label className="login-field" htmlFor="reg-phone">
              <span>Mobile Number (SMS OTP)</span>
              <div className="login-input-wrap">
                <span className="login-input-icon" aria-hidden="true">
                  <Phone size={17} />
                </span>
                <input
                  id="reg-phone"
                  type="tel"
                  className="has-left-icon"
                  autoComplete="tel"
                  required
                  disabled={busy}
                  placeholder="+919876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </label>
          )}

          <PasswordField
            id="reg-password"
            name="password"
            label="Password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={busy}
            leftIcon={<Lock size={17} />}
          />

          {/* Password Strength Indicator */}
          {strength.level !== "empty" && (
            <div className="strength-meter" aria-live="polite">
              <div className="strength-bars">
                {[1, 2, 3, 4].map((segment) => (
                  <span
                    key={segment}
                    className={
                      segment <= strength.score
                        ? `strength-bar is-${strength.level}`
                        : "strength-bar"
                    }
                  />
                ))}
              </div>
              <span className={`strength-label is-${strength.level}`}>
                {strength.label}
              </span>
            </div>
          )}

          <PasswordField
            id="reg-confirm-password"
            name="confirmPassword"
            label="Confirm Password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
            disabled={busy}
            leftIcon={<Lock size={17} />}
          />

          {/* Terms & Conditions Acceptance */}
          <label className="terms-checkbox" htmlFor="reg-terms">
            <input
              id="reg-terms"
              type="checkbox"
              checked={acceptedTerms}
              disabled={busy}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
            />
            <span>
              I agree to the{" "}
              <Link to="/terms" className="terms-link">
                Terms &amp; Conditions
              </Link>{" "}
              and{" "}
              <Link to="/privacy-policy" className="terms-link">
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button className="login-submit-btn" type="submit" disabled={busy}>
            {busy ? "Sending Code..." : "Verify & Create Account"}
          </button>
        </form>

        {/* Google Sign-up */}
        <GoogleSignInButton
          disabled={busy}
          buttonText="signup_with"
          fallbackLabel="Create account with Google"
          onCredential={onGoogleSignUp}
          onError={onGoogleError}
        />

        <p className="login-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>

        <small className="login-role-note">
          <ShieldCheck
            size={16}
            className="login-shield-icon"
            aria-hidden="true"
          />
          Your personal information is securely encrypted.
        </small>
      </section>
    </main>
  );
}
