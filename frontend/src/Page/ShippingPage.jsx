import { useState } from "react";
import { MapPin, Truck } from "lucide-react";
import usePageTitle from "../hooks/usePageTitle";
import { checkPincode } from "../services/api";
import "../css/StorefrontPages.css";

/**
 * Shipping Information & Pincode Serviceability Checker page (/shipping).
 */
export default function ShippingPage() {
  usePageTitle("Shipping & Delivery");
  const [pincode, setPincode] = useState("");
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);

  async function handleCheck(event) {
    event.preventDefault();
    if (!pincode.trim()) return;

    try {
      setChecking(true);
      const data = await checkPincode(pincode.trim());
      setResult(data);
    } catch (err) {
      setResult({
        serviceable: false,
        message: err?.message || "Could not verify pincode.",
      });
    } finally {
      setChecking(false);
    }
  }

  return (
    <main className="sf-page">
      <div className="sf-page-head">
        <div>
          <h1>Shipping Information</h1>
          <p className="sf-muted">
            Delivery timelines, shipping rates, and pincode availability.
          </p>
        </div>
      </div>

      <div className="sf-two-col">
        <section className="sf-card">
          <div className="sf-card-title">
            <Truck size={18} aria-hidden="true" />
            <h2>Delivery Rates &amp; Timelines</h2>
          </div>
          <ul className="sf-list">
            <li className="sf-list-item">
              <span>Orders ₹999 and above</span>
              <strong className="sf-ok">FREE Delivery</strong>
            </li>
            <li className="sf-list-item">
              <span>Orders under ₹999</span>
              <strong>₹49 Flat Fee</strong>
            </li>
            <li className="sf-list-item">
              <span>Metro &amp; Tier-1 Cities</span>
              <span>2 – 3 business days</span>
            </li>
            <li className="sf-list-item">
              <span>Standard Pan-India</span>
              <span>3 – 5 business days</span>
            </li>
          </ul>
        </section>

        <section className="sf-card">
          <div className="sf-card-title">
            <MapPin size={18} aria-hidden="true" />
            <h2>Check Your Pincode</h2>
          </div>
          <form className="sf-form" onSubmit={handleCheck}>
            <label>
              6-Digit Postal Code
              <input
                type="text"
                maxLength={6}
                pattern="[0-9]{6}"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="e.g. 440001"
                required
              />
            </label>
            <button
              type="submit"
              className="sf-btn sf-btn-primary"
              disabled={checking}
            >
              {checking ? "Checking..." : "Check Availability"}
            </button>
          </form>

          {result && (
            <p
              className={result.serviceable ? "sf-ok" : "sf-err"}
              style={{ marginTop: "12px" }}
            >
              {result.serviceable
                ? `Deliverable to ${result.city} (${result.zone}) — Est. ${result.estimatedDeliveryDate}`
                : result.message}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
