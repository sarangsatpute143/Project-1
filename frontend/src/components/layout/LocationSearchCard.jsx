import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MapPin,
  Navigation,
  Search,
} from "lucide-react";
import { checkPincode } from "../../services/api";

async function enrichWithDeliveryEta(details) {
  const cleanPin = String(details?.pincode || "").trim();
  if (!/^\d{6}$/.test(cleanPin)) return details;

  try {
    const eta = await checkPincode(cleanPin);
    if (eta?.serviceable) {
      return {
        ...details,
        estimatedDeliveryDate: eta.estimatedDeliveryDate || "",
        deliveryZone: eta.zone || "",
      };
    }
  } catch {
    // Keep base location details if pincode ETA service is unavailable
  }
  return details;
}

/**
 * Interactive delivery location card supporting browser GPS detection
 * and manual 6-digit pincode lookup via OpenStreetMap Nominatim + MarketHub ETA.
 */
export default function LocationSearchCard({ location, onLocationSaved }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [manualPincode, setManualPincode] = useState("");
  const [searchingPincode, setSearchingPincode] = useState(false);

  async function reverseGeocode(latitude, longitude) {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
        { headers: { "Accept-Language": "en" } },
      );

      if (!response.ok) {
        throw new Error("Unable to fetch address details");
      }

      const data = await response.json();
      const address = data.address || {};
      const city =
        address.city ||
        address.town ||
        address.village ||
        address.suburb ||
        address.county ||
        "Unknown Location";

      const locationDetails = await enrichWithDeliveryEta({
        latitude,
        longitude,
        city,
        state: address.state || "",
        pincode: address.postcode || "",
        country: address.country || "",
        fullAddress: data.display_name || `${city}, ${address.state || ""}`,
        detectedAt: new Date().toISOString(),
      });

      onLocationSaved(locationDetails);
    } catch {
      onLocationSaved({
        latitude,
        longitude,
        city: "Detected Location",
        state: "",
        pincode: "",
        fullAddress: `Lat: ${latitude.toFixed(4)}, Lon: ${longitude.toFixed(4)}`,
        detectedAt: new Date().toISOString(),
      });
    }
  }

  function getLocation() {
    setError("");
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await reverseGeocode(
            position.coords.latitude,
            position.coords.longitude,
          );
        } catch {
          setError("Failed to resolve your address from GPS coordinates.");
        } finally {
          setLoading(false);
        }
      },
      (geoError) => {
        setLoading(false);
        switch (geoError.code) {
          case geoError.PERMISSION_DENIED:
            setError(
              "Location permission was denied. Please enter your 6-digit pincode below.",
            );
            break;
          case geoError.POSITION_UNAVAILABLE:
            setError(
              "Location information is unavailable. Try entering a pincode.",
            );
            break;
          case geoError.TIMEOUT:
            setError("Location request timed out. Please try again.");
            break;
          default:
            setError("Could not detect location.");
            break;
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }

  async function handlePincodeSearch(event) {
    event.preventDefault();
    const trimmed = manualPincode.trim();
    if (!trimmed) return;

    setSearchingPincode(true);
    setError("");

    try {
      const isIndianPin = /^\d{6}$/.test(trimmed);
      const nominatimUrl = `https://nominatim.openstreetmap.org/search?postalcode=${encodeURIComponent(trimmed)}&format=json&addressdetails=1${isIndianPin ? "&countrycodes=in" : ""}`;

      const [etaResult, nomResults] = await Promise.all([
        isIndianPin ? checkPincode(trimmed).catch(() => null) : Promise.resolve(null),
        fetch(nominatimUrl, { headers: { "Accept-Language": "en" } })
          .then((res) => (res.ok ? res.json() : []))
          .catch(() => []),
      ]);

      const firstItem = Array.isArray(nomResults) && nomResults.length > 0 ? nomResults[0] : null;
      const address = firstItem?.address || {};

      if (etaResult?.serviceable || firstItem) {
        const nomCity =
          address.city ||
          address.town ||
          address.village ||
          address.state_district ||
          address.county ||
          "";
        const city = etaResult?.city || nomCity || trimmed;
        const state = address.state || "";
        const cleanFullAddress =
          firstItem?.display_name ||
          [city, state, trimmed, "India"].filter(Boolean).join(", ");

        const manualLocation = {
          ...(firstItem
            ? {
                latitude: parseFloat(firstItem.lat),
                longitude: parseFloat(firstItem.lon),
              }
            : {}),
          city,
          state,
          pincode: trimmed,
          country: address.country || "India",
          fullAddress: cleanFullAddress,
          estimatedDeliveryDate: etaResult?.estimatedDeliveryDate || "",
          deliveryZone: etaResult?.zone || "",
          detectedAt: new Date().toISOString(),
        };

        onLocationSaved(manualLocation);
        setManualPincode("");
      } else {
        setError(
          etaResult?.message || `No serviceable address found for pincode "${trimmed}".`,
        );
      }
    } catch {
      setError("Failed to fetch address for this pincode.");
    } finally {
      setSearchingPincode(false);
    }
  }

  return (
    <div className="location-page-card">
      <div className="location-page-header">
        <div className="location-page-badge">
          <MapPin size={22} />
        </div>
        <div>
          <h2 className="location-page-title">Choose your Delivery Location</h2>
          <p className="location-page-subtitle">
            Detect your live location or enter your pincode
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={getLocation}
        disabled={loading}
        className="location-page-detect-btn"
      >
        {loading ? (
          <>
            <Loader2 size={18} className="location-spin" />
            <span>Detecting your location...</span>
          </>
        ) : (
          <>
            <Navigation size={18} />
            <span>Detect My Current Location</span>
          </>
        )}
      </button>

      <div className="location-page-divider">
        <span>or enter pincode</span>
      </div>

      <form onSubmit={handlePincodeSearch} className="location-page-form">
        <input
          id="location-pincode-input"
          name="pincode"
          type="text"
          value={manualPincode}
          onChange={(e) => setManualPincode(e.target.value)}
          placeholder="Enter Pincode (e.g. 440001)"
          aria-label="Enter delivery pincode"
          className="location-page-input"
          inputMode="numeric"
        />
        <button
          type="submit"
          disabled={searchingPincode || !manualPincode.trim()}
          className="location-page-apply-btn"
        >
          {searchingPincode ? (
            <Loader2 size={16} className="location-spin" />
          ) : (
            <Search size={16} />
          )}
          Apply
        </button>
      </form>

      {error && (
        <div className="location-page-error" role="alert">
          <AlertCircle size={16} className="location-error-icon" />
          <span>{error}</span>
        </div>
      )}

      {location && (
        <div className="location-page-active">
          <div className="location-page-active-head">
            <CheckCircle2 size={16} />
            <span>
              Current Delivery Location
              {location.estimatedDeliveryDate
                ? ` — Est. ${location.estimatedDeliveryDate}`
                : ""}
            </span>
          </div>
          <p className="location-page-active-city">
            {location.city} {location.pincode ? `(${location.pincode})` : ""}
          </p>
          <p className="location-page-active-addr">{location.fullAddress}</p>
        </div>
      )}
    </div>
  );
}
