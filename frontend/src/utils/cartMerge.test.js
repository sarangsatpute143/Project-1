import assert from "node:assert/strict";
import test from "node:test";
import { ensureJsxTestLoader } from "../test/jsxLoader.js";

ensureJsxTestLoader();

const { mergeGuestAndRemoteCart } = await import("./cartMerge.ts");

test("mergeGuestAndRemoteCart combines matching items, preserves variants, and emits sync instructions", () => {
  const remoteItems = [
    {
      _id: "p1",
      name: "Organic Oats",
      price: 200,
      stock: 5,
      qty: 2,
      variantId: "v1",
    },
  ];

  const guestItems = [
    {
      _id: "p1",
      name: "Organic Oats",
      price: 200,
      stock: 5,
      qty: 2,
      variantId: "v1",
    },
    {
      _id: "p1",
      name: "Organic Oats",
      price: 350,
      stock: 4,
      qty: 1,
      variantId: "v2",
    },
    {
      _id: "p2",
      name: "Green Tea",
      price: 150,
      stock: 10,
      qty: 3,
    },
  ];

  const { mergedItems, syncInstructions } = mergeGuestAndRemoteCart(
    guestItems,
    remoteItems,
  );

  assert.equal(mergedItems.length, 3);
  assert.equal(mergedItems[0].qty, 4);
  assert.equal(mergedItems[1].variantId, "v2");
  assert.equal(mergedItems[1].qty, 1);
  assert.equal(mergedItems[2]._id, "p2");
  assert.equal(mergedItems[2].qty, 3);

  assert.deepEqual(syncInstructions, [
    { action: "update", productId: "p1", quantity: 4, variantId: "v1" },
    { action: "add", productId: "p1", quantity: 1, variantId: "v2" },
    { action: "add", productId: "p2", quantity: 3, variantId: null },
  ]);
});

test("mergeGuestAndRemoteCart clamps merged quantities to available stock", () => {
  const remoteItems = [
    { _id: "p1", name: "Oats", price: 100, stock: 3, qty: 2 },
  ];
  const guestItems = [
    { _id: "p1", name: "Oats", price: 100, stock: 3, qty: 5 },
  ];

  const { mergedItems, syncInstructions } = mergeGuestAndRemoteCart(
    guestItems,
    remoteItems,
  );

  assert.equal(mergedItems[0].qty, 3);
  assert.deepEqual(syncInstructions, [
    { action: "update", productId: "p1", quantity: 3, variantId: null },
  ]);
});
