import { isStaffUser } from "../Admin/admin/adminPermissions.js";
import type { User } from "../types";

interface RedirectLocation {
  state?: { from?: unknown } | null;
  search?: string;
}

/**
 * Extracts and validates an internal redirect path from router state or ?redirect=.
 * Blocks external or protocol-relative URLs to prevent open-redirect attacks.
 */
export function getSafeRedirectPath(location?: RedirectLocation | null): string {
  const statePath =
    typeof location?.state?.from === "string" ? location.state.from : "";
  const queryPath = new URLSearchParams(location?.search || "").get("redirect");
  const candidate = statePath || queryPath || "/";

  if (candidate.startsWith("/") && !candidate.startsWith("//")) {
    return candidate;
  }

  return "/";
}

/**
 * Resolves the post-login destination from the backend-authorized user role.
 * Staff/admin accounts default to /admin; customers cannot be routed into /admin.
 */
export function getPostAuthDestination(
  user: Partial<User> | null | undefined,
  requestedPath = "/",
): string {
  const safePath =
    typeof requestedPath === "string" &&
    requestedPath.startsWith("/") &&
    !requestedPath.startsWith("//")
      ? requestedPath
      : "/";

  if (isStaffUser(user)) {
    return safePath === "/" ? "/admin" : safePath;
  }

  return safePath.startsWith("/admin") ? "/" : safePath;
}
