import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { applyServiceWorkerUpdate } from "../../utils/serviceWorker";

/**
 * Displays a slim reload prompt when a new PWA service worker version is ready.
 */
export default function UpdatePrompt() {
  const [registration, setRegistration] = useState(null);

  useEffect(() => {
    function handleUpdate(event) {
      setRegistration(event.detail || null);
    }

    window.addEventListener("mh:sw-update", handleUpdate);
    return () => window.removeEventListener("mh:sw-update", handleUpdate);
  }, []);

  if (!registration) return null;

  return (
    <div className="sf-offline-banner" role="status" aria-live="polite">
      <RefreshCw size={15} aria-hidden="true" />
      <span>A new version of MarketHub is available.</span>
      <button
        type="button"
        className="sf-btn sf-btn-secondary"
        style={{ minHeight: 30, padding: "4px 10px", fontSize: 12.5 }}
        onClick={() => applyServiceWorkerUpdate(registration)}
      >
        Reload
      </button>
    </div>
  );
}
