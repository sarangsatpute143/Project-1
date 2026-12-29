import { useState } from "react";
import { MapPin } from "lucide-react";
import { checkPincode } from "../../services/api";

/**
 * Delivery pincode serviceability and estimated arrival checker for product pages.
 */
export default function PincodeChecker() {
  const [pincode, setPincode] = useState("");
  const [pincodeInfo, setPincodeInfo] = useState(null);
  const [checkingPin, setCheckingPin] = useState(false);

  async function handleCheckPincode(event) {
    event.preventDefault();
    if (!pincode.trim()) return;

    try {
      setCheckingPin(true);
      const res = await checkPincode(pincode.trim());
      setPincodeInfo(res);
    } catch (err) {
      setPincodeInfo({
        serviceable: false,
        message: err?.message || "Could not check pincode.",
      });
    } finally {
      setCheckingPin(false);
    }
  }

  return (
    <form className="sf-pincode-box" onSubmit={handleCheckPincode}>
      <div className="sf-pincode-input-row">
        <MapPin size={16} aria-hidden="true" />
        <input
          id="pdp-pincode"
          name="pincode"
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          value={pincode}
          onChange={(e) => setPincode(e.target.value)}
          placeholder="Enter 6-digit pincode for ETA"
          aria-label="Enter 6-digit delivery pincode"
        />
        <button
          type="submit"
          className="sf-btn sf-btn-secondary"
          disabled={checkingPin}
        >
          {checkingPin ? "Checking..." : "Check"}
        </button>
      </div>

      {pincodeInfo && (
        <small className={pincodeInfo.serviceable ? "sf-ok" : "sf-err"}>
          {pincodeInfo.serviceable
            ? `Deliverable to ${pincodeInfo.city} (${pincodeInfo.zone}) — Est. ${pincodeInfo.estimatedDeliveryDate}`
            : pincodeInfo.message}
        </small>
      )}
    </form>
  );
}
