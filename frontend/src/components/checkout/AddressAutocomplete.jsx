import { useEffect, useRef } from "react";
import { getMapConfig } from "../../services/api";

const SCRIPT_ID = "markethub-google-maps";
let googleMapsPromise = null;

// Cache the loader promise to prevent duplicate scripts and hanging promises
function loadGoogleMaps(apiKey) {
  if (window.google?.maps?.places) {
    return Promise.resolve();
  }

  if (googleMapsPromise) {
    return googleMapsPromise;
  }

  googleMapsPromise = new Promise((resolve, reject) => {
    let script = document.getElementById(SCRIPT_ID);

    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places`;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    script.addEventListener("load", resolve, { once: true });
    script.addEventListener(
      "error",
      (err) => {
        googleMapsPromise = null; // Reset cache so retry is possible
        reject(err);
      },
      { once: true },
    );
  });

  return googleMapsPromise;
}

//
export default function AddressAutocomplete({
  value = "",
  onChange,
  required = true,
  placeholder = "Flat, street, area",
  className = "",
  disabled = false,
  ...restProps
}) {
  const inputRef = useRef(null);
  const onChangeRef = useRef(onChange);

  // Keep onChange ref updated without triggering effect re-runs
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let cancelled = false;
    let placeListener;
    let autocomplete;
    const inputEl = inputRef.current;

    async function setup() {
      try {
        const config = await getMapConfig().catch(() => ({}));
        const apiKey =
          config?.mapsApiKey || import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

        if (!apiKey) return;

        await loadGoogleMaps(apiKey);

        if (cancelled || !inputEl) return;

        autocomplete = new window.google.maps.places.Autocomplete(
          inputEl,
          {
            types: ["address"],
            fields: ["formatted_address"],
          },
        );

        placeListener = autocomplete.addListener("place_changed", () => {
          const place = autocomplete.getPlace();
          if (place.formatted_address) {
            onChangeRef.current?.(place.formatted_address);
          }
        });
      } catch (error) {
        console.error("Could not load Google Maps:", error);
      }
    }

    setup();

    return () => {
      cancelled = true;
      placeListener?.remove();
      if (inputEl && window.google?.maps?.event) {
        window.google.maps.event.clearInstanceListeners(inputEl);
      }
    };
  }, []); // Runs once on mount; does not re-create Autocomplete when parent re-renders

  const handleKeyDown = (event) => {
    // Prevent accidental form submission when pressing Enter in autocomplete dropdown
    if (event.key === "Enter") {
      event.preventDefault();
    }
  };

  return (
    <div className="address-autocomplete-wrapper">
      <input
        ref={inputRef}
        value={value ?? ""}
        onChange={(event) => onChange?.(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        className={className}
        autoComplete="street-address"
        {...restProps}
      />

      <small>Google address suggestions appear when Maps is configured.</small>
    </div>
  );
}
