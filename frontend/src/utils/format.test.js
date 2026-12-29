import test from "node:test";
import assert from "node:assert/strict";
import { ensureJsxTestLoader } from "../test/jsxLoader.js";

ensureJsxTestLoader();

const {
  calculateDelivery,
  formatOrderCode,
  formatPhoneWithCountryCode,
  getCartCount,
  getCartItemKey,
  getCartSubtotal,
  money,
} = await import("./format.ts");

test("calculateDelivery gives free delivery at ₹999+ and ₹49 below", () => {
  assert.equal(calculateDelivery(0), 0);
  assert.equal(calculateDelivery(499), 49);
  assert.equal(calculateDelivery(999), 0);
  assert.equal(calculateDelivery(1500), 0);
});

test("getCartItemKey keeps product variants distinct", () => {
  assert.equal(getCartItemKey({ _id: "p1" }), "p1");
  assert.equal(getCartItemKey({ id: "p2", variantId: "v9" }), "p2::v9");
});

test("getCartSubtotal and getCartCount sum price and quantity accurately", () => {
  const items = [
    { price: 200, qty: 2 },
    { price: 150, qty: 3 },
  ];
  assert.equal(getCartSubtotal(items), 850);
  assert.equal(getCartCount(items), 5);
  assert.equal(money(850).includes("850"), true);
});

test("formatPhoneWithCountryCode normalizes 10-digit Indian phone numbers", () => {
  assert.equal(formatPhoneWithCountryCode("9876543210"), "+919876543210");
  assert.equal(formatPhoneWithCountryCode(" 98765 43210 "), "+919876543210");
  assert.equal(formatPhoneWithCountryCode("+919876543210"), "+919876543210");
});

test("money formats amounts exclusively in Indian Rupees", () => {
  assert.equal(money(1000), "₹1,000");
  assert.equal(money("invalid"), "₹0");
});

test("formatOrderCode keeps short MH order codes intact and slices long ObjectIds", () => {
  assert.equal(formatOrderCode("MH62026635"), "MH62026635");
  assert.equal(formatOrderCode("65a1b2c3d4e5f6a7b8c9d001"), "b8c9d001");
});
