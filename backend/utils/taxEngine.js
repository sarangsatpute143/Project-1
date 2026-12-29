/**
 * GST Tax Calculation Engine
 * Complies with Indian Goods and Services Tax guidelines.
 * Calculates CGST + SGST for intra-state delivery, and IGST for inter-state delivery.
 */

const CATEGORY_GST_RATES = {
  groceries: 5,
  fashion: 5,
  "personal care": 12,
  "home & living": 12,
  electronics: 18,
};

const DEFAULT_GST_RATE = 12;

const INDIAN_STATE_CODES = {
  MAHARASHTRA: "MH",
  KARNATAKA: "KA",
  DELHI: "DL",
  "NEW DELHI": "DL",
  TAMILNADU: "TN",
  "TAMIL NADU": "TN",
  TELANGANA: "TS",
  "ANDHRA PRADESH": "AP",
  GUJARAT: "GJ",
  RAJASTHAN: "RJ",
  "UTTAR PRADESH": "UP",
  "WEST BENGAL": "WB",
  KERALA: "KL",
  PUNJAB: "PB",
  HARYANA: "HR",
  "MADHYA PRADESH": "MP",
  BIHAR: "BR",
  ODISHA: "OD",
  ASSAM: "AS",
  GOA: "GA",
};

function normalizeStateCode(stateValue = "MH") {
  const cleaned = String(stateValue || "MH")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, " ");
  return INDIAN_STATE_CODES[cleaned] || cleaned;
}

export function calculateGst(items = [], customerState = "MH", delivery = 0) {
  const storeState = normalizeStateCode(process.env.STORE_STATE || "MH");
  const buyerState = normalizeStateCode(customerState);
  const isInterstate = storeState !== buyerState;

  let totalTaxable = 0;
  let totalGst = 0;

  const itemsTax = (items || []).map((item) => {
    const category = String(item.category || "").toLowerCase();
    const rate = CATEGORY_GST_RATES[category] ?? DEFAULT_GST_RATE;
    const price = Number(item.price || 0);
    const quantity = Number(item.quantity || 1);
    const lineTotal = price * quantity;

    // Calculate tax amount for this line item
    const taxAmount = Math.round(((lineTotal * rate) / 100) * 100) / 100;

    totalTaxable += lineTotal;
    totalGst += taxAmount;

    return {
      productId: item.productId,
      name: item.name,
      rate: `${rate}%`,
      lineTotal,
      taxAmount,
    };
  });

  // Delivery tax (Standard 18% on transport services)
  const deliveryTax =
    delivery > 0 ? Math.round(((delivery * 18) / 100) * 100) / 100 : 0;
  totalGst = Math.round((totalGst + deliveryTax) * 100) / 100;

  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (isInterstate) {
    igst = totalGst;
  } else {
    cgst = Math.round((totalGst / 2) * 100) / 100;
    sgst = Math.round((totalGst - cgst) * 100) / 100;
  }

  return {
    storeState,
    customerState: buyerState,
    isInterstate,
    taxableAmount: totalTaxable,
    delivery,
    deliveryTax,
    totalGst,
    breakdown: {
      cgst,
      sgst,
      igst,
    },
    itemsTax,
  };
}
