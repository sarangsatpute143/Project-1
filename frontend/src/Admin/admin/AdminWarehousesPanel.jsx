import { Plus } from "lucide-react";
import WarehouseRouteTester from "./WarehouseRouteTester";

/**
 * Admin Operations -> Warehouses panel: add fulfillment hubs and test order routing.
 */
export default function AdminWarehousesPanel({
  warehouses,
  loading,
  warehouseForm,
  setWarehouseForm,
  creatingWarehouse,
  onCreateWarehouse,
  showToast,
}) {
  return (
    <div className="admin-stack">
      <form className="inline-panel-form" onSubmit={onCreateWarehouse}>
        <label>
          Code
          <input
            type="text"
            value={warehouseForm.code}
            onChange={(e) =>
              setWarehouseForm({ ...warehouseForm, code: e.target.value })
            }
            placeholder="WH-CENTRAL"
            required
          />
        </label>
        <label>
          Hub Name
          <input
            type="text"
            value={warehouseForm.name}
            onChange={(e) =>
              setWarehouseForm({ ...warehouseForm, name: e.target.value })
            }
            placeholder="Nagpur Central Hub"
            required
          />
        </label>
        <label>
          City
          <input
            type="text"
            value={warehouseForm.city}
            onChange={(e) =>
              setWarehouseForm({ ...warehouseForm, city: e.target.value })
            }
            required
          />
        </label>
        <label>
          State Code
          <input
            type="text"
            value={warehouseForm.state}
            onChange={(e) =>
              setWarehouseForm({ ...warehouseForm, state: e.target.value })
            }
            placeholder="MH"
            required
          />
        </label>
        <label>
          Pincode
          <input
            type="text"
            value={warehouseForm.pincode}
            onChange={(e) =>
              setWarehouseForm({ ...warehouseForm, pincode: e.target.value })
            }
            placeholder="440001"
            required
          />
        </label>
        <label>
          States Served (comma-separated)
          <input
            type="text"
            value={warehouseForm.serviceableRegions}
            onChange={(e) =>
              setWarehouseForm({
                ...warehouseForm,
                serviceableRegions: e.target.value,
              })
            }
            placeholder="MH, MP, CG"
          />
        </label>

        <button
          type="submit"
          className="primary-button"
          disabled={creatingWarehouse}
        >
          <Plus size={15} />
          {creatingWarehouse ? "Adding..." : "Add Warehouse"}
        </button>
      </form>

      {loading ? (
        <p className="table-message">Loading warehouses...</p>
      ) : (
        <div className="table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Warehouse Name</th>
                <th>Location</th>
                <th>Serviceable Regions</th>
              </tr>
            </thead>
            <tbody>
              {warehouses.map((wh) => (
                <tr key={wh.code || wh._id}>
                  <td>
                    <strong>{wh.code}</strong>
                  </td>
                  <td>{wh.name}</td>
                  <td>
                    {wh.city}, {wh.state} — {wh.pincode}
                  </td>
                  <td>
                    {Array.isArray(wh.serviceableRegions) &&
                    wh.serviceableRegions.length > 0
                      ? wh.serviceableRegions.join(", ")
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <WarehouseRouteTester showToast={showToast} />
    </div>
  );
}
