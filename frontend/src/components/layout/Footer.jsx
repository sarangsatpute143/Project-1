import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Banknote,
  Camera,
  CreditCard,
  Globe,
  Play,
  QrCode,
  ShieldCheck,
  Smartphone,
  Tv,
} from "lucide-react";
import { useToast } from "../../context/ToastContext";
import { subscribeNewsletter } from "../../services/api";
import "../../css/Footer.css";

/**
 * Global site footer with store contact details, support/policy links, and newsletter.
 */
export default function Footer() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState("");
  const { showToast } = useToast();

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) return;

    try {
      setBusy(true);
      setError("");
      const res = await subscribeNewsletter(cleanEmail);
      setSubscribed(true);
      setEmail("");
      showToast(res?.message || "Thank you for subscribing!");
    } catch (err) {
      setError(err?.message || "Could not subscribe right now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <footer className="site-footer">
      {/* Main Footer */}
      <div className="footer-main">
        {/* Store Info & Contact */}
        <div className="footer-column footer-about">
          <Link to="/" className="footer-logo">
            MarketHub
          </Link>
          <p className="footer-tagline">Your everyday store.</p>

          <div className="footer-contact">
            <h3>Contact Us</h3>
            <address>
              <p>
                <strong>Email: </strong>
                <a
                  href="mailto:sarangsatpute143@gmail.com"
                  className="footer-contact-link"
                >
                  sarangsatpute143@gmail.com
                </a>
              </p>
              <p>
                <strong>Phone: </strong>
                <a href="tel:+919834058896" className="footer-contact-link">
                  9834058896
                </a>
              </p>
              <p>
                <strong>Location: </strong>
                <a
                  href="https://maps.google.com/?q=Nagpur,+Maharashtra,+India"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-contact-link"
                >
                  Nagpur, Maharashtra-440017, India
                </a>
              </p>
            </address>
          </div>
        </div>

        {/* Customer Support */}
        <div className="footer-column">
          <h3>Customer Support</h3>
          <ul>
            <li>
              <Link to="/contact">Contact Us</Link>
            </li>
            <li>
              <Link to="/profile">My Account</Link>
            </li>
            <li>
              <Link to="/track-order">Track Order</Link>
            </li>
            <li>
              <Link to="/orders">My Orders</Link>
            </li>
            <li>
              <Link to="/shipping">Shipping Information</Link>
            </li>
            <li>
              <Link to="/faq">FAQs</Link>
            </li>
          </ul>
        </div>

        {/* Policies */}
        <div className="footer-column">
          <h3>Policies</h3>
          <ul>
            <li>
              <Link to="/privacy-policy">Privacy Policy</Link>
            </li>
            <li>
              <Link to="/terms">Terms &amp; Conditions</Link>
            </li>
            <li>
              <Link to="/return-policy">Return &amp; Refund Policy</Link>
            </li>
            <li>
              <Link to="/cancellation-policy">Cancellation Policy</Link>
            </li>
            <li>
              <Link to="/admin">Admin</Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Newsletter */}
      <div className="footer-newsletter">
        <div className="newsletter-content">
          <h3>Stay Updated</h3>
          <p>Subscribe to receive the latest offers and updates.</p>
        </div>

        <form className="newsletter-form" onSubmit={handleSubmit}>
          <label htmlFor="footer-email" className="sr-only">
            Email address
          </label>
          <input
            type="email"
            id="footer-email"
            name="email"
            autoComplete="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
            required
          />
          <button type="submit" disabled={busy}>
            {busy ? "Subscribing..." : "Subscribe"}
          </button>
        </form>

        {subscribed && <p>Thank you for subscribing!</p>}
        {error && <p role="alert">{error}</p>}
      </div>

      {/* App Download, Social Links & Payment */}
      <div className="footer-connect">
        <div className="footer-connect-group">
          <span className="footer-connect-label">Download App</span>
          <div className="footer-app-download">
            <button
              type="button"
              className="app-badge"
              onClick={() => showToast("MarketHub iOS app is coming soon!")}
            >
              <Smartphone size={16} aria-hidden="true" />
              <span>
                <small>Download on the</small>
                <strong>App Store</strong>
              </span>
            </button>
            <button
              type="button"
              className="app-badge"
              onClick={() => showToast("MarketHub Android app is coming soon!")}
            >
              <Play size={16} aria-hidden="true" />
              <span>
                <small>GET IT ON</small>
                <strong>Google Play</strong>
              </span>
            </button>
          </div>
        </div>

        <div className="footer-connect-group">
          <span className="footer-connect-label">Follow Us</span>
          <div className="footer-social">
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Globe size={15} aria-hidden="true" /> Facebook
            </a>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Camera size={15} aria-hidden="true" /> Instagram
            </a>
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Tv size={15} aria-hidden="true" /> YouTube
            </a>
          </div>
        </div>

        <div className="footer-connect-group">
          <span className="footer-connect-label">
            <ShieldCheck size={13} aria-hidden="true" />
            100% Secure Payments
          </span>
          <div className="payment-methods">
            <span>
              <QrCode size={14} aria-hidden="true" /> UPI
            </span>
            <span>
              <CreditCard size={14} aria-hidden="true" /> Visa
            </span>
            <span>
              <CreditCard size={14} aria-hidden="true" /> Mastercard
            </span>
            <span>
              <CreditCard size={14} aria-hidden="true" /> RuPay
            </span>
            <span>
              <Banknote size={14} aria-hidden="true" /> Cash on Delivery
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="footer-bottom">
        <p>
          &copy; {new Date().getFullYear()} <span>MarketHub</span>. All rights
          reserved.
        </p>
      </div>
    </footer>
  );
}
