import LocationPicker from "../components/layout/LocationPicker";
import usePageTitle from "../hooks/usePageTitle";

/**
 * Standalone /location page route displaying the delivery location picker.
 */
export default function LocationPage() {
  usePageTitle("Delivery Location");

  return (
    <main className="sf-page">
      <LocationPicker />
    </main>
  );
}
