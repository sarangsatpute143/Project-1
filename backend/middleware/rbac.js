/**
 * Fine-Grained Role-Based Access Control (RBAC) Middleware
 * Defines roles, granular permissions, and verification gates.
 */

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

export const STAFF_ROLES = Object.keys(ROLE_PERMISSIONS).filter(
  (role) => role !== "customer"
);

/**
 * Checks if a specific role possesses a permission
 */
export function roleHasPermission(role, permission) {
  const allowed = ROLE_PERMISSIONS[role] || [];
  if (allowed.includes("*") || allowed.includes(permission)) return true;

  // Check wildcards like "products:*"
  const [resource] = permission.split(":");
  if (allowed.includes(`${resource}:*`)) return true;

  return false;
}

/**
 * Checks if a user object possesses a granular permission (via role or custom permissions)
 */
export function userHasPermission(user, requiredPermission) {
  if (!user) return false;
  const userRole = user.role || "customer";
  if (userRole === "superadmin" || userRole === "admin") return true;

  const customPerms = Array.isArray(user.permissions) ? user.permissions : [];
  if (customPerms.includes("*") || customPerms.includes(requiredPermission)) {
    return true;
  }

  return roleHasPermission(userRole, requiredPermission);
}

/**
 * Express middleware to enforce specific granular permissions
 * @param {string} requiredPermission e.g. "products:write", "orders:status"
 */
export function hasPermission(requiredPermission) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required." });
    }

    if (userHasPermission(req.user, requiredPermission)) {
      return next();
    }

    const userRole = req.user.role || "customer";
    return res.status(403).json({
      message: `Access denied. Role '${userRole}' lacks required permission '${requiredPermission}'.`,
    });
  };
}

