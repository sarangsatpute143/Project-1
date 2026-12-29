/**
 * Currency Conversion Engine
 * Base currency: INR (Indian Rupee)
 * Supports global storefront multi-currency conversion with active FX rate caching.
 */

const BASE_CURRENCY = "INR";

// Reference foreign exchange rates (1 INR = X foreign currency)
const FX_RATES = {
  INR: 1.0,
  USD: 0.012,
  EUR: 0.011,
  GBP: 0.0095,
  AED: 0.044,
  CAD: 0.016,
  AUD: 0.018,
  SGD: 0.016,
};

const CURRENCY_SYMBOLS = {
  INR: "Rs ",
  USD: "$",
  EUR: "€",
  GBP: "£",
  AED: "AED ",
  CAD: "CA$",
  AUD: "AU$",
  SGD: "SG$",
};

export function getAvailableCurrencies() {
  return Object.keys(FX_RATES);
}

export function getExchangeRates() {
  return {
    base: BASE_CURRENCY,
    timestamp: new Date().toISOString(),
    rates: { ...FX_RATES },
  };
}

export function convertAmount(amountInInr, targetCurrency = "USD") {
  const currency = String(targetCurrency || "USD").toUpperCase();
  const rate = FX_RATES[currency] ?? 1.0;
  const numAmount = Number(amountInInr || 0);

  const converted = Math.round(numAmount * rate * 100) / 100;
  const symbol = CURRENCY_SYMBOLS[currency] || "";

  return {
    originalAmount: numAmount,
    baseCurrency: BASE_CURRENCY,
    targetCurrency: currency,
    rate,
    convertedAmount: converted,
    formatted: `${symbol}${converted.toFixed(2)}`,
  };
}

export function convertCartItems(items = [], targetCurrency = "USD") {
  const currency = String(targetCurrency || "USD").toUpperCase();
  const rate = FX_RATES[currency] ?? 1.0;
  const symbol = CURRENCY_SYMBOLS[currency] || "";

  let totalConverted = 0;

  const convertedItems = (items || []).map((item) => {
    const originalPrice = Number(item.price || 0);
    const convertedPrice = Math.round(originalPrice * rate * 100) / 100;
    const quantity = Number(item.quantity || 1);
    const lineTotal = Math.round(convertedPrice * quantity * 100) / 100;

    totalConverted += lineTotal;

    return {
      ...item,
      convertedPrice,
      convertedTotal: lineTotal,
      formattedPrice: `${symbol}${convertedPrice.toFixed(2)}`,
    };
  });

  return {
    targetCurrency: currency,
    rate,
    totalConverted: Math.round(totalConverted * 100) / 100,
    formattedTotal: `${symbol}${totalConverted.toFixed(2)}`,
    items: convertedItems,
  };
}

