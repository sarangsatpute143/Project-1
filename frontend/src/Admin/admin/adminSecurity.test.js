import test from "node:test";
import assert from "node:assert/strict";
import { ensureJsxTestLoader } from "../../test/jsxLoader.js";

ensureJsxTestLoader();

const {
  getAllowedAdminTabs,
  getAllowedOperationTabs,
  hasAdminPermission,
  isFullAdmin,
  isStaffUser,
} = await import("./adminPermissions.js");
const { getErrorMessage, getRecordId } = await import("./adminHelpers.js");

test("isStaffUser rejects null, unauthenticated, and customer accounts", () => {
  assert.equal(isStaffUser(null), false);
  assert.equal(isStaffUser({}), false);
  assert.equal(isStaffUser({ role: "customer" }), false);

  assert.equal(isStaffUser({ role: "admin" }), true);
  assert.equal(isStaffUser({ role: "superadmin" }), true);
  assert.equal(isStaffUser({ role: "catalog_manager" }), true);
  assert.equal(isStaffUser({ role: "fulfillment_staff" }), true);
  assert.equal(isStaffUser({ role: "customer_support" }), true);
});

test("isFullAdmin grants full access only to admin and superadmin", () => {
  assert.equal(isFullAdmin({ role: "admin" }), true);
  assert.equal(isFullAdmin({ role: "superadmin" }), true);
  assert.equal(isFullAdmin({ role: "catalog_manager" }), false);
  assert.equal(isFullAdmin({ role: "customer" }), false);
});

test("hasAdminPermission checks role permissions and custom user permissions", () => {
  const catalogManager = { role: "catalog_manager" };
  assert.equal(hasAdminPermission(catalogManager, "products:write"), true);
  assert.equal(hasAdminPermission(catalogManager, "catalog:batch"), true);
  assert.equal(hasAdminPermission(catalogManager, "orders:status"), false);

  const customUser = {
    role: "customer_support",
    permissions: ["products:read"],
  };
  assert.equal(hasAdminPermission(customUser, "orders:read"), true);
  assert.equal(hasAdminPermission(customUser, "products:read"), true);
  assert.equal(hasAdminPermission(customUser, "products:delete"), false);
});

test("getAllowedAdminTabs filters sidebar tabs per role", () => {
  assert.deepEqual(getAllowedAdminTabs({ role: "customer" }), []);
  assert.deepEqual(getAllowedAdminTabs({ role: "admin" }), [
    "overview",
    "products",
    "orders",
    "analytics",
    "operations",
    "staff",
  ]);
  assert.deepEqual(getAllowedAdminTabs({ role: "catalog_manager" }), [
    "overview",
    "products",
  ]);
  assert.deepEqual(getAllowedAdminTabs({ role: "fulfillment_staff" }), [
    "overview",
    "orders",
    "operations",
  ]);
  assert.deepEqual(getAllowedAdminTabs({ role: "customer_support" }), [
    "overview",
    "orders",
    "operations",
  ]);
});

test("getAllowedOperationTabs restricts sub-tabs for non-admin staff", () => {
  assert.deepEqual(getAllowedOperationTabs({ role: "admin" }), [
    "coupons",
    "returns",
    "warehouses",
    "subscriptions",
  ]);
  assert.deepEqual(getAllowedOperationTabs({ role: "fulfillment_staff" }), [
    "returns",
  ]);
  assert.deepEqual(getAllowedOperationTabs({ role: "catalog_manager" }), []);
});

test("adminHelpers extract safe IDs and error messages", () => {
  assert.equal(getRecordId({ _id: "abc123" }), "abc123");
  assert.equal(getRecordId({ id: 42 }), "42");
  assert.equal(getRecordId(null), "");

  assert.equal(getErrorMessage("Failed", "Fallback"), "Failed");
  assert.equal(getErrorMessage(new Error("Boom"), "Fallback"), "Boom");
  assert.equal(getErrorMessage(null, "Fallback"), "Fallback");
});
