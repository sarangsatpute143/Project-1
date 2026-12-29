export const ROLE_PERMISSIONS = {
  superadmin: ["*"],
  admin: ["*"],
  catalog_manager: [
    "products:read",
    "products:write",
    "products:delete",
    "categories:manage",
    "catalog:batch",
  ],
  fulfillment_staff: [
    "orders:read",
    "orders:status",
    "returns:read",
    "returns:write",
    "warehouses:read",
  ],
  customer_support: [
    "orders:read",
    "returns:read",
    "returns:write",
    "users:read",
    "reviews:manage",
    "subscriptions:read",
  ],
  customer: [
    "profile:read",
    "profile:write",
    "orders:create",
    "orders:read_own",
  ],
};

/**
 * Returns true for any authenticated non-customer staff or admin role.
 */
export function isStaffUser(user) {
  return Boolean(user?.role && user.role !== "customer");
}

/**
 * Returns true if the user is a full store administrator or superadmin.
 */
export function isFullAdmin(user) {
  return user?.role === "admin" || user?.role === "superadmin";
}

/**
 * Checks whether a user possesses a given RBAC permission.
 */
export function hasAdminPermission(user, permission) {
  if (!user) return false;
  if (isFullAdmin(user)) return true;

  const customPerms = Array.isArray(user.permissions) ? user.permissions : [];
  if (customPerms.includes("*") || customPerms.includes(permission)) {
    return true;
  }

  const rolePerms = ROLE_PERMISSIONS[user.role] || [];
  if (rolePerms.includes("*") || rolePerms.includes(permission)) {
    return true;
  }

  const [resource] = String(permission).split(":");
  return rolePerms.includes(`${resource}:*`);
}

/**
 * Returns the ordered list of AdminPage tab IDs accessible to the user.
 */
export function getAllowedAdminTabs(user) {
  if (!isStaffUser(user)) return [];

  const tabs = ["overview"];

  if (
    hasAdminPermission(user, "products:read") ||
    hasAdminPermission(user, "products:write")
  ) {
    tabs.push("products");
  }

  if (
    hasAdminPermission(user, "orders:read") ||
    hasAdminPermission(user, "orders:status")
  ) {
    tabs.push("orders");
  }

  if (isFullAdmin(user)) {
    tabs.push("analytics");
  }

  if (isFullAdmin(user) || hasAdminPermission(user, "returns:read")) {
    tabs.push("operations");
  }

  if (isFullAdmin(user)) {
    tabs.push("staff");
  }

  return tabs;
}

/**
 * Returns the Operations sub-tabs accessible to the user.
 */
export function getAllowedOperationTabs(user) {
  if (isFullAdmin(user)) {
    return ["coupons", "returns", "warehouses", "subscriptions"];
  }

  const ops = [];
  if (hasAdminPermission(user, "returns:read")) {
    ops.push("returns");
  }
  return ops;
}
