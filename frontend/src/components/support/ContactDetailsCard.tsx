import { Mail, MapPin, Phone } from "lucide-react";

/**
 * Store customer support contact card (email, phone, physical location).
 */
export default function ContactDetailsCard() {
  return (
    <section className="sf-card">
      <h2>Store Support Details</h2>
      <ul className="sf-list">
        <li className="sf-list-item">
          <span>
            <Mail size={16} aria-hidden="true" /> Email
          </span>
          <a href="mailto:sarangsatpute143@gmail.com">
            sarangsatpute143@gmail.com
          </a>
        </li>
        <li className="sf-list-item">
          <span>
            <Phone size={16} aria-hidden="true" /> Phone
          </span>
          <a href="tel:+919834058896">+91 98340 58896</a>
        </li>
        <li className="sf-list-item">
          <span>
            <MapPin size={16} aria-hidden="true" /> Address
          </span>
          <span>Nagpur, Maharashtra 440017, India</span>
        </li>
      </ul>
    </section>
  );
}
