import { Link } from "react-router-dom";
import { HelpCircle } from "lucide-react";
import usePageTitle from "../hooks/usePageTitle";
import "../css/StorefrontPages.css";

const FAQS = [
  {
    question: "How much does delivery cost?",
    answer:
      "Delivery is free on orders of ₹999 or more. Orders below ₹999 have a flat ₹49 standard delivery charge.",
  },
  {
    question: "Which payment methods are supported?",
    answer:
      "We accept Cash on Delivery (COD), PhonePe, and Google Pay / Razorpay UPI.",
  },
  {
    question: "How do I track or cancel my order?",
    answer:
      "Open My Orders from your account menu. Orders in 'Pending Payment' or 'Received' status can be cancelled directly, and you can also download a PDF invoice.",
  },
  {
    question: "How do returns and exchanges work?",
    answer:
      "You can request a return or exchange from your Orders page within 7 days of delivery for damaged, wrong, or mismatched items.",
  },
  {
    question: "How do loyalty points work?",
    answer:
      "Signed-in customers earn loyalty points on completed orders. View your balance and transaction history on your My Account page.",
  },
];

/**
 * Frequently Asked Questions page (/faq).
 */
export default function FaqPage() {
  usePageTitle("FAQ");
  return (
    <main className="sf-page">
      <div className="sf-page-head">
        <div>
          <h1>Frequently Asked Questions</h1>
          <p className="sf-muted">
            Quick answers about orders, payments, shipping, and returns.
          </p>
        </div>
        <Link to="/contact" className="sf-btn sf-btn-secondary">
          Still need help? Contact Us
        </Link>
      </div>

      <div className="sf-stack">
        {FAQS.map((item) => (
          <article key={item.question} className="sf-card">
            <div className="sf-card-title">
              <HelpCircle size={18} aria-hidden="true" />
              <h2>{item.question}</h2>
            </div>
            <p className="sf-muted">{item.answer}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
