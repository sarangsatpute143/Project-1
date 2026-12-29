import { Check, Home } from "lucide-react";

/**
 * Registration Stage 3: Account verified & created confirmation screen.
 */
export default function RegisterSuccessStep({ onContinue }) {
  return (
    <main className="login-page">
      <section className="login-card reg-success-card">
        <div className="success-badge-wrap" aria-hidden="true">
          <span className="confetti-dot dot-1" />
          <span className="confetti-dot dot-2" />
          <span className="confetti-dot dot-3" />
          <span className="confetti-dot dot-4" />
          <div className="success-badge-circle">
            <Check size={34} strokeWidth={3} />
          </div>
        </div>

        <h1 className="reg-success-title">Account Created!</h1>
        <p className="reg-success-subtitle">
          Your MarketHub account has been successfully created and verified.
        </p>

        <button
          type="button"
          className="login-submit-btn reg-home-btn"
          onClick={onContinue}
        >
          <Home size={18} aria-hidden="true" />
          <span>Go to Home</span>
        </button>
      </section>
    </main>
  );
}
