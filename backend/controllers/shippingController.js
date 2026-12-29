import Pincode from "../models/Pincode.js";
import mongoose from "mongoose";
import { calculateGst } from "../utils/taxEngine.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

// Built-in postal rule database covering major regions
const DEFAULT_PINCODES = [
  { pincode: "400001", city: "Mumbai", state: "MH", zone: "Metro", codAvailable: true, estimatedDays: 2 },
  { pincode: "110001", city: "New Delhi", state: "DL", zone: "Metro", codAvailable: true, estimatedDays: 2 },
  { pincode: "560001", city: "Bengaluru", state: "KA", zone: "Metro", codAvailable: true, estimatedDays: 3 },
  { pincode: "440001", city: "Nagpur", state: "MH", zone: "Tier-1", codAvailable: true, estimatedDays: 2 },
  { pincode: "500001", city: "Hyderabad", state: "TG", zone: "Metro", codAvailable: true, estimatedDays: 3 },
  { pincode: "600001", city: "Chennai", state: "TN", zone: "Metro", codAvailable: true, estimatedDays: 3 },
  { pincode: "700001", city: "Kolkata", state: "WB", zone: "Metro", codAvailable: true, estimatedDays: 4 },
  { pincode: "380001", city: "Ahmedabad", state: "GJ", zone: "Tier-1", codAvailable: true, estimatedDays: 3 },
  { pincode: "411001", city: "Pune", state: "MH", zone: "Metro", codAvailable: true, estimatedDays: 2 },
];

/**
 * Validates delivery serviceability and estimated delivery window for a 6-digit pincode
 */
export async function checkPincode(req, res, next) {
  try {
    const pincode = String(req.params.pincode || "").trim();

    if (!/^\d{6}$/.test(pincode)) {
      return res.status(400).json({
        serviceable: false,
        message: "Please enter a valid 6-digit postal code.",
      });
    }

    let result = null;

    if (isDatabaseConnected()) {
      result = await Pincode.findOne({ pincode, active: true }).lean();
    }

    if (!result) {
      result = DEFAULT_PINCODES.find((p) => p.pincode === pincode);
    }

    // Default heuristic for serviceable pin-codes in India
    if (!result) {
      const estimatedDays = pincode.startsWith("4") ? 2 : 4; // Local Western India (MH/GJ) is 2 days
      result = {
        pincode,
        city: "Standard Delivery Area",
        state: "IN",
        zone: "Standard",
        codAvailable: true,
        estimatedDays,
      };
    }

    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() + result.estimatedDays);

    return res.json({
      serviceable: true,
      pincode: result.pincode,
      city: result.city,
      state: result.state,
      zone: result.zone,
      codAvailable: result.codAvailable,
      estimatedDays: result.estimatedDays,
      estimatedDeliveryDate: deliveryDate.toLocaleDateString("en-IN", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Calculates itemized GST tax breakdown (CGST/SGST vs IGST)
 */
export function calculateTax(req, res, next) {
  try {
    const { items, customerState = "MH", delivery = 0 } = req.body || {};

    if (!Array.isArray(items)) {
      return res.status(400).json({ message: "Cart items array is required." });
    }

    const taxCalculation = calculateGst(items, customerState, Number(delivery || 0));
    return res.json(taxCalculation);
  } catch (error) {
    next(error);
  }
}

