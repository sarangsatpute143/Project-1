import { useState } from "react";
import { Route } from "lucide-react";
import { findFulfillmentRoute } from "../../services/api";
import { getErrorMessage } from "./adminHelpers";

/**
 * Allows staff/admins to test which fulfillment warehouse serves a given state and pincode.
 */
export default function WarehouseRouteTester({ showToast }) {
  const [state, setState] = useState("MH");
  const [pincode, setPincode] = useState("440001");
  const [testing, setTesting] = useState(false);
  const [routeResult, setRouteResult] = useState(null);

  async function handleTestRoute(event) {
    event.preventDefault();
    try {
      setTesting(true);
      const res = await findFulfillmentRoute({
        state: state.trim().toUpperCase(),
        pincode: pincode.trim(),
      });
      setRouteResult(res?.allocatedWarehouse || null);
    } catch (err) {
      showToast?.(getErrorMessage(err, "Could not test warehouse routing."));
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="detail-card">
      <h3>Test Warehouse Dispatch Routing</h3>
      <form className="inline-panel-form" onSubmit={handleTestRoute}>
        <label>
          Destination State Code
          <input
            type="text"
            value={state}
            onChange={(e) => setState(e.target.value)}
            placeholder="MH, DL, KA..."
            required
          />
        </label>
        <label>
          Destination Pincode
          <input
            type="text"
            maxLength={6}
            value={pincode}
            onChange={(e) => setPincode(e.target.value)}
            placeholder="440001"
            required
          />
        </label>
        <button type="submit" className="secondary-button" disabled={testing}>
          <Route size={15} aria-hidden="true" />
          {testing ? "Checking..." : "Find Optimal Hub"}
        </button>
      </form>

      {routeResult && (
        <p className="table-message" style={{ textAlign: "left", marginTop: "8px" }}>
          Allocated Hub: <strong>{routeResult.code}</strong> — {routeResult.name} (
          {routeResult.dispatchCity}, {routeResult.dispatchState})
        </p>
      )}
    </div>
  );
}
