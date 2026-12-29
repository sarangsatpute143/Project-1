import { ArrowLeft } from "lucide-react";
import OtpInput from "../common/OtpInput";
import AuthBrandHeader from "./AuthBrandHeader";

function formatTimer(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

/**
 * Registration Stage 2: 6-digit email or mobile OTP verification with resend countdown.
 */
export default function RegisterOtpStep({
  method,
  otpTarget,
  devCodeHint,
  otp,
  setOtp,
  resendSeconds,
  busy,
  error,
  onSubmit,
  onResend,
  onEditDetails,
}) {
  return (
    <main className="login-page">
      <section className="login-card">
        <AuthBrandHeader />

        <h1 className="login-card-title">
          {method === "email" ? "Verify your email" : "Verify your mobile"}
        </h1>
        <p className="login-card-subtitle">
          We&apos;ve sent a 6-digit verification code to{" "}
          <strong>{otpTarget}</strong>
        </p>

        {devCodeHint && (
          <p className="reg-dev-hint">Demo verification code: {devCodeHint}</p>
        )}

        <form className="login-form" onSubmit={onSubmit}>
          <OtpInput value={otp} onChange={setOtp} disabled={busy} />

          <div className="otp-resend-row">
            <span>Didn&apos;t receive the code? </span>
            {resendSeconds > 0 ? (
              <span className="otp-countdown">
                Resend OTP ({formatTimer(resendSeconds)})
              </span>
            ) : (
              <button
                type="button"
                className="otp-resend-btn"
                disabled={busy}
                onClick={onResend}
              >
                Resend OTP
              </button>
            )}
          </div>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="login-submit-btn"
            type="submit"
            disabled={busy || otp.length < 6}
          >
            {busy ? "Verifying..." : "Verify & Continue"}
          </button>

          <button
            type="button"
            className="reg-back-step-btn"
            disabled={busy}
            onClick={onEditDetails}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Edit registration details
          </button>
        </form>
      </section>
    </main>
  );
}
