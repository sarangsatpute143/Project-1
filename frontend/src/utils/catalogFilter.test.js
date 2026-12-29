import test from "node:test";
import assert from "node:assert/strict";
import { ensureJsxTestLoader } from "../test/jsxLoader.js";

ensureJsxTestLoader();

const { filterAndSortProducts } = await import("./catalogFilter.ts");

const SAMPLE = [
  { name: "Organic Oats", category: "Groceries", price: 189, rating: 4.8, stock: 12 },
  { name: "Wireless Earbuds", category: "Electronics", price: 1499, rating: 4.6, stock: 0 },
  { name: "Cotton T-Shirt", category: "Fashion", price: 499, rating: 3.9, stock: 8 },
];

test("filterAndSortProducts filters by category and search query", () => {
  const groceries = filterAndSortProducts(SAMPLE, { category: "Groceries" });
  assert.equal(groceries.length, 1);
  assert.equal(groceries[0].name, "Organic Oats");

  const search = filterAndSortProducts(SAMPLE, { search: "earbuds" });
  assert.equal(search.length, 1);
  assert.equal(search[0].name, "Wireless Earbuds");
});

test("filterAndSortProducts filters by price range, rating, and stock", () => {
  const midPriced = filterAndSortProducts(SAMPLE, {
    minPrice: 200,
    maxPrice: 1000,
  });
  assert.deepEqual(
    midPriced.map((p) => p.name),
    ["Cotton T-Shirt"],
  );

  const highRatedInStock = filterAndSortProducts(SAMPLE, {
    minRating: 4.5,
    inStock: true,
  });
  assert.deepEqual(
    highRatedInStock.map((p) => p.name),
    ["Organic Oats"],
  );
});

test("filterAndSortProducts sorts by price and rating", () => {
  const lowToHigh = filterAndSortProducts(SAMPLE, { sort: "price-low" });
  assert.deepEqual(
    lowToHigh.map((p) => p.price),
    [189, 499, 1499],
  );

  const highToLow = filterAndSortProducts(SAMPLE, { sort: "price-high" });
  assert.deepEqual(
    highToLow.map((p) => p.price),
    [1499, 499, 189],
  );
});
