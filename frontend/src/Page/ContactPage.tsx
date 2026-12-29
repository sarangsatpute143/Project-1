import ContactDetailsCard from "../components/support/ContactDetailsCard";
import ContactInquiryForm from "../components/support/ContactInquiryForm";
import usePageTitle from "../hooks/usePageTitle";
import "../css/StorefrontPages.css";

/**
 * Customer Support & Contact Us page (/contact) composing separated support components.
 */
export default function ContactPage() {
  usePageTitle("Contact Us");

  return (
    <main className="sf-page">
      <div className="sf-page-head">
        <div>
          <h1>Contact Us</h1>
          <p className="sf-muted">
            Have a question about an order, delivery, or product? Reach out to
            our support team.
          </p>
        </div>
      </div>

      <div className="sf-two-col">
        <ContactDetailsCard />
        <ContactInquiryForm />
      </div>
    </main>
  );
}
