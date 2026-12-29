import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import { submitContactMessage } from "../../services/api";

/**
 * Customer inquiry submission form persisted via POST /api/support/contact.
 */
export default function ContactInquiryForm() {
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    try {
      setBusy(true);
      const res = await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
      });
      setSent(true);
      setName("");
      setEmail("");
      setMessage("");
      showToast(res?.message || "Thank you! Your message has been received.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not send message. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="sf-card">
      <h2>Send Us a Message</h2>
      {sent ? (
        <div className="sf-stack">
          <p className="sf-ok">
            We received your inquiry and will reply to your email shortly.
          </p>
          <button
            type="button"
            className="sf-btn sf-btn-secondary"
            onClick={() => setSent(false)}
          >
            Send Another Inquiry
          </button>
        </div>
      ) : (
        <form className="sf-form" onSubmit={handleSubmit}>
          <label htmlFor="contact-name">
            Your Name
            <input
              id="contact-name"
              name="name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              disabled={busy}
              placeholder="Your full name"
            />
          </label>

          <label htmlFor="contact-email">
            Email Address
            <input
              id="contact-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={busy}
              placeholder="you@example.com"
            />
          </label>

          <label htmlFor="contact-message">
            Message
            <textarea
              id="contact-message"
              name="message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              disabled={busy}
              placeholder="Tell us how we can help..."
            />
          </label>

          {error && (
            <p role="alert" className="sf-alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="sf-btn sf-btn-primary"
            disabled={busy}
          >
            <Send size={15} aria-hidden="true" />
            {busy ? "Sending..." : "Send Message"}
          </button>
        </form>
      )}
    </section>
  );
}
