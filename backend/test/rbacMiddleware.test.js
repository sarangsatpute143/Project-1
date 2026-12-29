import test from "node:test";
import assert from "node:assert/strict";

import {
  ROLE_PERMISSIONS,
  STAFF_ROLES,
  hasPermission,
  roleHasPermission,
  userHasPermission,
} from "../middleware/rbac.js";
import User from "../models/User.js";
import { listStaff } from "../controllers/adminStaffController.js";

function createMockResponse() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

test("STAFF_ROLES includes staff/admin roles and excludes customer", () => {
  assert.equal(STAFF_ROLES.includes("customer"), false);
  assert.equal(STAFF_ROLES.includes("admin"), true);
  assert.equal(STAFF_ROLES.includes("superadmin"), true);
  assert.equal(STAFF_ROLES.includes("catalog_manager"), true);
  assert.equal(STAFF_ROLES.includes("fulfillment_staff"), true);
  assert.equal(STAFF_ROLES.includes("customer_support"), true);
  assert.ok(Object.keys(ROLE_PERMISSIONS).length >= 6);
});

test("roleHasPermission and userHasPermission evaluate granular RBAC rules", () => {
  assert.equal(roleHasPermission("admin", "anything:at_all"), true);
  assert.equal(roleHasPermission("superadmin", "staff:manage"), true);
  assert.equal(roleHasPermission("catalog_manager", "products:write"), true);
  assert.equal(roleHasPermission("catalog_manager", "orders:status"), false);
  assert.equal(roleHasPermission("fulfillment_staff", "returns:write"), true);
  assert.equal(roleHasPermission("customer", "products:write"), false);

  assert.equal(
    userHasPermission(
      { role: "customer_support", permissions: ["products:read"] },
      "products:read",
    ),
    true,
  );
  assert.equal(userHasPermission(null, "products:read"), false);
});

test("hasPermission middleware enforces 401, 403, and authorized pass-through", () => {
  const middleware = hasPermission("products:write");

  // 1. Unauthenticated -> 401
  const res401 = createMockResponse();
  let called = false;
  middleware({}, res401, () => {
    called = true;
  });
  assert.equal(called, false);
  assert.equal(res401.statusCode, 401);

  // 2. Unauthorized role -> 403
  const res403 = createMockResponse();
  called = false;
  middleware({ user: { role: "fulfillment_staff" } }, res403, () => {
    called = true;
  });
  assert.equal(called, false);
  assert.equal(res403.statusCode, 403);

  // 3. Authorized role -> calls next()
  const res200 = createMockResponse();
  called = false;
  middleware({ user: { role: "catalog_manager" } }, res200, () => {
    called = true;
  });
  assert.equal(called, true);
  assert.equal(res200.statusCode, 200);
});

test("User model schema supports all RBAC roles and granular permissions", () => {
  const roleEnum = User.schema.path("role")?.enumValues || [];
  for (const role of Object.keys(ROLE_PERMISSIONS)) {
    assert.equal(roleEnum.includes(role), true, `Missing role '${role}' in User schema enum`);
  }
  assert.ok(User.schema.path("permissions"), "User schema should define a permissions field");
});

test("listStaff strips passwordHash and resetPasswordToken from returned staff records", async () => {
  const res = createMockResponse();
  await listStaff({}, res, (err) => {
    throw err;
  });
  assert.ok(Array.isArray(res.body?.staff));
  assert.ok(res.body.staff.length > 0);
  for (const member of res.body.staff) {
    assert.equal("passwordHash" in member, false);
    assert.equal("password" in member, false);
    assert.equal("resetPasswordToken" in member, false);
    assert.equal("resetPasswordExpires" in member, false);
  }
});
