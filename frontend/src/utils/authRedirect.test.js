import test from "node:test";
import assert from "node:assert/strict";
import { ensureJsxTestLoader } from "../test/jsxLoader.js";

ensureJsxTestLoader();

const { getPostAuthDestination, getSafeRedirectPath } = await import(
  "./authRedirect.ts"
);

test("getSafeRedirectPath accepts internal paths and blocks external redirects", () => {
  assert.equal(
    getSafeRedirectPath({ state: { from: "/admin?tab=orders" }, search: "" }),
    "/admin?tab=orders",
  );
  assert.equal(
    getSafeRedirectPath({ search: "?redirect=/checkout" }),
    "/checkout",
  );
  assert.equal(
    getSafeRedirectPath({ search: "?redirect=https://evil.example" }),
    "/",
  );
  assert.equal(
    getSafeRedirectPath({ search: "?redirect=//evil.example" }),
    "/",
  );
});

test("getPostAuthDestination separates customer and admin/staff navigation", () => {
  const customer = { role: "customer" };
  const admin = { role: "admin" };
  const catalogManager = { role: "catalog_manager" };

  assert.equal(getPostAuthDestination(customer, "/"), "/");
  assert.equal(getPostAuthDestination(customer, "/checkout"), "/checkout");
  assert.equal(getPostAuthDestination(customer, "/admin"), "/");

  assert.equal(getPostAuthDestination(admin, "/"), "/admin");
  assert.equal(getPostAuthDestination(catalogManager, "/"), "/admin");
  assert.equal(
    getPostAuthDestination(admin, "/admin?tab=orders"),
    "/admin?tab=orders",
  );
});
