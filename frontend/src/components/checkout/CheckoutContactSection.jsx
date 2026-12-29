import { Check } from "lucide-react";

/**
 * Checkout Section 1: Customer contact information and optional SMS OTP verification.
 */
export default function CheckoutContactSection({
  form,
  updateField,
  updatePhone,
  busy,
  otpCode,
  setOtpCode,
  otpSent,
  otpVerified,
  otpBusy,
  otpMessage,
  requestOtp,
  confirmOtp,
}) {
  return (
    <section className="checkout-section">
      <h2>01 — Contact details</h2>
      <p className="checkout-section-desc">Where can we reach you?</p>

      <div className="checkout-fields">
        <label htmlFor="checkout-name">
          Full name
          <input
            id="checkout-name"
            name="name"
            autoComplete="name"
            value={form.name}
            onChange={updateField}
            required
            disabled={busy}
            placeholder="Your full name"
          />
        </label>

        <label htmlFor="checkout-email">
          Email address
          <input
            id="checkout-email"
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={updateField}
            required
            disabled={busy}
            placeholder="you@example.com"
          />
        </label>

        <label htmlFor="checkout-phone">
          Phone number
          <input
            id="checkout-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={updatePhone}
            required
            disabled={busy}
            placeholder="+919876543210"
          />
        </label>

        <div className="checkout-otp-row">
          <button
            type="button"
            className="checkout-secondary-btn"
            onClick={requestOtp}
            disabled={
              otpBusy || busy || form.phone.replace(/\D/g, "").length < 8
            }
          >
            {otpBusy ? "Sending..." : "Send SMS OTP"}
          </button>

          {otpSent && !otpVerified && (
            <>
              <input
                id="checkout-otp"
                className="checkout-otp-input"
                aria-label="SMS verification code"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="6-digit code"
              />
              <button
                type="button"
                className="checkout-secondary-btn"
                onClick={confirmOtp}
                disabled={otpBusy || otpCode.trim().length < 4}
              >
                Verify
              </button>
            </>
          )}

          {otpVerified && (
            <span className="checkout-verified-badge">
              <Check size={16} aria-hidden="true" /> Phone verified
            </span>
          )}
        </div>

        {otpMessage && <small className="checkout-hint">{otpMessage}</small>}
      </div>
    </section>
  );
}
