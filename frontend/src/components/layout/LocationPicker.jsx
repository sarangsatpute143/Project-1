import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, MapPin, X } from "lucide-react";
import useEscapeKey from "../../hooks/useEscapeKey";
import useFocusTrap from "../../hooks/useFocusTrap";
import LocationSearchCard from "./LocationSearchCard";
import "../../css/Loaction.css";

function readSavedLocation() {
  try {
    const saved = localStorage.getItem("user_location");
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

/**
 * Delivery location selector supporting compact header modal mode and inline card mode.
 */
export default function LocationPicker({ onLocationSelect, compact = false }) {
  const [location, setLocation] = useState(readSavedLocation);
  const [modalOpen, setModalOpen] = useState(false);
  const dialogRef = useRef(null);

  useEscapeKey(modalOpen, () => setModalOpen(false));
  useFocusTrap(modalOpen, dialogRef);

  // Sync location updates across Header modal and /location page
  useEffect(() => {
    function syncLocation() {
      setLocation(readSavedLocation());
    }
    window.addEventListener("mh:location-updated", syncLocation);
    return () => window.removeEventListener("mh:location-updated", syncLocation);
  }, []);

  function handleLocationSaved(locationDetails) {
    localStorage.setItem("user_location", JSON.stringify(locationDetails));
    setLocation(locationDetails);
    window.dispatchEvent(new Event("mh:location-updated"));
    onLocationSelect?.(locationDetails);
    if (compact) {
      setModalOpen(false);
    }
  }

  if (!compact) {
    return (
      <LocationSearchCard
        location={location}
        onLocationSaved={handleLocationSaved}
      />
    );
  }

  const locationText = location
    ? `${location.city}${location.pincode ? ` - ${location.pincode}` : ""}`
    : "Select Location";
  const etaText = location?.estimatedDeliveryDate
    ? `Delivery by ${location.estimatedDeliveryDate}`
    : "Fast doorstep delivery";

  const modalLayer = modalOpen ? (
    <div
      className="location-modal-overlay"
      onClick={() => setModalOpen(false)}
    >
      <div
        ref={dialogRef}
        className="location-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Choose delivery location"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="location-modal-close"
          onClick={() => setModalOpen(false)}
          aria-label="Close location picker"
        >
          <X size={18} aria-hidden="true" />
        </button>
        <LocationSearchCard
          location={location}
          onLocationSaved={handleLocationSaved}
        />
      </div>
    </div>
  ) : null;

  return (
    <div className="location-compact">
      <button
        type="button"
        className="location-detect-btn"
        onClick={() => setModalOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={modalOpen}
        title="Change delivery location or pincode"
      >
        <span className="location-title">{etaText}</span>
        <span className="location-subtitle-row">
          <MapPin size={13} className="location-icon location-pin" />
          <span className="location-label">{locationText}</span>
          <ChevronDown
            size={14}
            className="location-caret"
            aria-hidden="true"
          />
        </span>
      </button>

      {modalLayer &&
        (typeof document !== "undefined"
          ? createPortal(modalLayer, document.body)
          : modalLayer)}
    </div>
  );
}
