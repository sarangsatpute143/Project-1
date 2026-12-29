import mongoose from "mongoose";
import Warehouse from "../models/Warehouse.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

// Built-in national fulfillment hubs
export const DEFAULT_WAREHOUSES = [
  {
    code: "WH-WEST",
    name: "Mumbai West Logistics Hub",
    city: "Mumbai",
    state: "MH",
    pincode: "400001",
    serviceableRegions: ["MH", "GJ", "GA", "MP"],
    active: true,
  },
  {
    code: "WH-NORTH",
    name: "Delhi Capital Logistics Hub",
    city: "New Delhi",
    state: "DL",
    pincode: "110001",
    serviceableRegions: ["DL", "HR", "UP", "PB", "RJ", "UK", "HP"],
    active: true,
  },
  {
    code: "WH-SOUTH",
    name: "Bengaluru South Logistics Hub",
    city: "Bengaluru",
    state: "KA",
    pincode: "560001",
    serviceableRegions: ["KA", "TN", "KL", "TG", "AP"],
    active: true,
  },
  {
    code: "WH-EAST",
    name: "Kolkata East Logistics Hub",
    city: "Kolkata",
    state: "WB",
    pincode: "700001",
    serviceableRegions: ["WB", "OD", "JH", "BR", "AS"],
    active: true,
  },
];

/**
 * Intelligent dispatch routing: finds the closest warehouse to customer
 */
export function determineOptimalWarehouse(customerState = "MH", pincode = "") {
  const stateCode = String(customerState || "MH").trim().toUpperCase();
  const pin = String(pincode || "").trim();

  // 1. Direct state match in serviceable regions
  const matchedWarehouse = DEFAULT_WAREHOUSES.find((wh) =>
    wh.serviceableRegions.includes(stateCode)
  );

  if (matchedWarehouse) {
    return matchedWarehouse;
  }

  // 2. Postal prefix heuristics
  if (pin.startsWith("1") || pin.startsWith("2")) {
    return DEFAULT_WAREHOUSES[1]; // North / Delhi
  } else if (pin.startsWith("5") || pin.startsWith("6")) {
    return DEFAULT_WAREHOUSES[2]; // South / Bengaluru
  } else if (pin.startsWith("7")) {
    return DEFAULT_WAREHOUSES[3]; // East / Kolkata
  }

  // Default to primary West hub
  return DEFAULT_WAREHOUSES[0];
}

/**
 * List all fulfillment warehouses
 */
export async function getWarehouses(_req, res, next) {
  try {
    if (isDatabaseConnected()) {
      let warehouses = await Warehouse.find({ active: true }).lean();

      if (warehouses.length === 0) {
        // Auto-seed default fulfillment hubs
        try {
          warehouses = await Warehouse.insertMany(DEFAULT_WAREHOUSES);
        } catch {
          // ignore seed errors
        }
      }

      return res.json({ warehouses });
    }

    return res.json({ warehouses: DEFAULT_WAREHOUSES });
  } catch (error) {
    next(error);
  }
}

/**
 * Check fulfillment route for an address or pincode
 */
export function findFulfillmentRoute(req, res) {
  const { state = "MH", pincode = "400001" } = req.body || {};
  const warehouse = determineOptimalWarehouse(state, pincode);

  return res.json({
    customerDestination: { state, pincode },
    allocatedWarehouse: {
      code: warehouse.code,
      name: warehouse.name,
      dispatchCity: warehouse.city,
      dispatchState: warehouse.state,
    },
  });
}

/**
 * Admin: Add a new warehouse location
 */
export async function createWarehouse(req, res, next) {
  try {
    const { code, name, city, state, pincode, serviceableRegions = [] } = req.body || {};

    if (!code || !name || !city || !state || !pincode) {
      return res.status(400).json({ message: "Code, name, city, state and pincode are required." });
    }

    if (isDatabaseConnected()) {
      const cleanCode = String(code).trim().toUpperCase();
      const existing = await Warehouse.findOne({ code: cleanCode });
      if (existing) {
        return res.status(409).json({ message: "A warehouse with this code already exists." });
      }

      const warehouse = await Warehouse.create({
        code: cleanCode,
        name: String(name).trim(),
        city: String(city).trim(),
        state: String(state).trim().toUpperCase(),
        pincode: String(pincode).trim(),
        serviceableRegions: Array.isArray(serviceableRegions) ? serviceableRegions : [],
        active: true,
      });

      return res.status(201).json({ message: "Warehouse created successfully.", warehouse });
    }

    return res.status(503).json({ message: "Database connection required." });
  } catch (error) {
    next(error);
  }
}

