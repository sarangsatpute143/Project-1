import { useEffect, useState } from "react";
import { CheckCircle2, Plug, RefreshCw, XCircle } from "lucide-react";
import { getIntegrationStatus } from "../../services/api";

const INTEGRATION_LABELS = [
  ["razorpay", "Razorpay / Google Pay"],
  ["phonepe", "PhonePe Gateway"],
  ["cloudinary", "Cloudinary Media"],
  ["shippo", "Shippo Shipping"],
  ["twilioVerify", "Twilio SMS OTP"],
  ["resend", "Resend Email"],
  ["googleOAuth", "Google Sign-In"],
  ["googleMaps", "Google Maps"],
];

/**
 * Displays live configuration status of backend payment, shipping, media, and auth integrations.
 */
export default function IntegrationStatusCard() {
  const [statusMap, setStatusMap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    getIntegrationStatus()
      .then((res) => {
        if (!isCancelled) {
          setStatusMap(res?.integrations || null);
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setStatusMap(null);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [reloadKey]);

  return (
    <section className="admin-panel">
      <div className="section-heading">
        <div>
          <h2>Store Integrations Status</h2>
          <p>Verify which payment, shipping, and media services are active.</p>
        </div>

        <button
          type="button"
          className="text-button"
          disabled={loading}
          onClick={() => {
            setLoading(true);
            setReloadKey((k) => k + 1);
          }}
        >
          <RefreshCw size={15} aria-hidden="true" />
          {loading ? "Checking..." : "Check Status"}
        </button>
      </div>

      {!statusMap ? (
        <p className="table-message">
          {loading
            ? "Checking backend integrations..."
            : "Connect the backend server to inspect live integration keys."}
        </p>
      ) : (
        <div className="integration-grid">
          {INTEGRATION_LABELS.map(([key, label]) => {
            const active = Boolean(statusMap[key]);
            return (
              <div
                key={key}
                className={`integration-item ${active ? "is-connected" : "is-missing"}`}
              >
                <span className="integration-name">
                  <Plug size={14} aria-hidden="true" />
                  {label}
                </span>
                <span
                  className={`stock-pill ${active ? "stock-ok" : "stock-low"}`}
                >
                  {active ? (
                    <>
                      <CheckCircle2 size={12} aria-hidden="true" /> Active
                    </>
                  ) : (
                    <>
                      <XCircle size={12} aria-hidden="true" /> Not Set
                    </>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
