import { Link } from "react-router-dom";
import usePageTitle from "../hooks/usePageTitle";
import "../css/StorefrontPages.css";

const POLICIES = {
  privacy: {
    title: "Privacy Policy",
    subtitle: "How MarketHub collects, uses, and protects your information.",
    sections: [
      {
        heading: "Information We Collect",
        body: "We collect only the contact, delivery address, and order details required to process your purchases and keep you informed about delivery status.",
      },
      {
        heading: "Payment Security",
        body: "Online payments are processed securely through PhonePe and Razorpay. MarketHub never stores your card, PIN, or UPI credentials.",
      },
      {
        heading: "Your Controls",
        body: "You can review or update your account name and phone number anytime from the My Account page, or contact support for account inquiries.",
      },
    ],
  },
  terms: {
    title: "Terms & Conditions",
    subtitle: "Guidelines for shopping on MarketHub.",
    sections: [
      {
        heading: "Orders & Availability",
        body: "All orders are subject to product stock availability. Prices are displayed in Indian Rupees (INR) and verified server-side at checkout.",
      },
      {
        heading: "Accounts",
        body: "You are responsible for keeping your password and OTP codes confidential and providing accurate delivery information.",
      },
      {
        heading: "Changes to Terms",
        body: "MarketHub may update store terms periodically to reflect new payment, shipping, or compliance requirements.",
      },
    ],
  },
  returns: {
    title: "Return & Refund Policy",
    subtitle: "Easy 7-day returns and replacements on eligible items.",
    sections: [
      {
        heading: "Eligibility",
        body: "Items that arrive damaged, defective, or different from what you ordered can be returned or exchanged within 7 days of delivery from the Orders page.",
      },
      {
        heading: "Inspection & Resolution",
        body: "Once your return is picked up and inspected by our warehouse team, refunds or replacement dispatches are processed automatically.",
      },
    ],
  },
  cancellation: {
    title: "Cancellation Policy",
    subtitle: "When and how you can cancel an order.",
    sections: [
      {
        heading: "Before Dispatch",
        body: "Orders in 'Pending Payment' or 'Received' status can be cancelled immediately from the My Orders page.",
      },
      {
        heading: "After Packing or Dispatch",
        body: "Once an order is confirmed, packed, or shipped, please wait for delivery and submit a return request if you no longer need the item.",
      },
    ],
  },
};

/**
 * Reusable store policy page for /privacy-policy, /terms, /return-policy, and /cancellation-policy.
 */
export default function PolicyPage({ policyKey = "privacy" }) {
  const policy = POLICIES[policyKey] || POLICIES.privacy;
  usePageTitle(policy.title);

  return (
    <main className="sf-page">
      <div className="sf-page-head">
        <div>
          <h1>{policy.title}</h1>
          <p className="sf-muted">{policy.subtitle}</p>
        </div>
        <Link to="/products" className="sf-btn sf-btn-secondary">
          Continue Shopping
        </Link>
      </div>

      <div className="sf-stack">
        {policy.sections.map((section) => (
          <section key={section.heading} className="sf-card">
            <h2>{section.heading}</h2>
            <p className="sf-muted">{section.body}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
