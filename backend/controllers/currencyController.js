import {
  getExchangeRates,
  convertAmount,
  convertCartItems,
  getAvailableCurrencies,
} from "../utils/currencyConverter.js";

/**
 * Get active foreign exchange rates for global shoppers
 */
export function listCurrencyRates(_req, res) {
  return res.json(getExchangeRates());
}

/**
 * Convert price or cart contents into shopper's local currency
 */
export function convertCurrency(req, res) {
  const { amount, items, currency = "USD" } = req.body || {};
  const targetCurrency = String(currency).toUpperCase();

  const supported = getAvailableCurrencies();
  if (!supported.includes(targetCurrency)) {
    return res.status(400).json({
      message: `Unsupported currency. Supported currencies: ${supported.join(", ")}`,
    });
  }

  if (Array.isArray(items)) {
    const result = convertCartItems(items, targetCurrency);
    return res.json(result);
  }

  const result = convertAmount(amount, targetCurrency);
  return res.json(result);
}

