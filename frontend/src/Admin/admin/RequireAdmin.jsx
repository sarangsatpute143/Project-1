import { Link, Navigate, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import usePageTitle from "../../hooks/usePageTitle";
import { isStaffUser } from "./adminPermissions";
import "./AdminModals.css";

function AccessRestrictedCard({ user }) {
  usePageTitle("Access Restricted");

  return (
    <main className="admin-guard-page">
      <section className="admin-guard-card" role="alert">
        <ShieldAlert size={36} />
        <h1>Access Restricted</h1>
        <p>
          Signed in as <strong>{user?.email || "customer"}</strong> (role:{" "}
          <code>{user?.role || "customer"}</code>). Staff or store owner
          permissions are required to view the admin dashboard.
        </p>
        <Link to="/" className="admin-guard-link">
          Back to Storefront
        </Link>
      </section>
    </main>
  );
}

/**
 * Route guard protecting /admin from unauthenticated and customer accounts.
 */
export default function RequireAdmin({ children }) {
  const { user, isAuthenticated, authReady } = useAuth();
  const location = useLocation();

  if (!authReady) {
    return (
      <main className="admin-guard-page">
        <p>Verifying session...</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (!isStaffUser(user)) {
    return <AccessRestrictedCard user={user} />;
  }

  return children;
}
