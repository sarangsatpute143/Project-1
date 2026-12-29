import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import {
  Heart,
  House,
  Laptop,
  LogIn,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  ShoppingCart,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { isStaffUser } from "../../Admin/admin/adminPermissions";
import { useAuth } from "../../context/AuthContext";
import useFocusTrap from "../../hooks/useFocusTrap";
import "../../css/SideBar.css";

const SHOP_LINKS = [
  { label: "Home", to: "/", icon: House },
  { label: "Shop All", to: "/products", icon: ShoppingBag },
  {
    label: "Groceries",
    to: "/products?category=Groceries",
    icon: ShoppingBasket,
  },
  { label: "Fashion", to: "/products?category=Fashion", icon: Shirt },
  { label: "Electronics", to: "/products?category=Electronics", icon: Laptop },
];

const GUEST_LINKS = [
  { label: "My Cart", to: "/cart", icon: ShoppingCart },
  { label: "Sign In", to: "/login", icon: LogIn },
  { label: "Create Account", to: "/register", icon: UserPlus },
];

const MEMBER_LINKS = [
  { label: "My Profile", to: "/profile", icon: User },
  { label: "My Orders", to: "/orders", icon: Package },
  { label: "My Cart", to: "/cart", icon: ShoppingCart },
  { label: "Wishlist", to: "/wishlist", icon: Heart },
];

/**
 * Slide-out mobile and desktop navigation drawer.
 */
export default function SideBar({ anchor = "left" }) {
  const [open, setOpen] = useState(false);
  const drawerRef = useRef(null);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  useFocusTrap(open, drawerRef);

  const direction = ["left", "right", "top", "bottom"].includes(anchor)
    ? anchor
    : "left";

  const accountLinks = isAuthenticated ? MEMBER_LINKS : GUEST_LINKS;

  function closeDrawer() {
    setOpen(false);
  }

  function handleLogout() {
    logout();
    closeDrawer();
    navigate("/");
  }

  // Close with Escape key and lock background scroll when open
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const drawerLayer = (
    <>
      {open && (
        <div
          className="sidebar-backdrop"
          onClick={closeDrawer}
          aria-hidden="true"
        />
      )}

      <aside
        ref={drawerRef}
        className={`sidebar-drawer sidebar-drawer--${direction}${open ? " is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Store navigation"
        aria-hidden={!open}
      >
        <div className="sidebar-header">
          <Link to="/" className="sidebar-brand" onClick={closeDrawer}>
            MarketHub
          </Link>
          <button
            type="button"
            className="sidebar-close"
            onClick={closeDrawer}
            aria-label="Close menu"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav className="sidebar-body">
          <ul className="sidebar-list">
            {SHOP_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="sidebar-link"
                    onClick={closeDrawer}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <hr className="sidebar-divider" />

          <ul className="sidebar-list">
            {accountLinks.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="sidebar-link"
                    onClick={closeDrawer}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}

            {isStaffUser(user) && (
              <li>
                <Link
                  to="/admin"
                  className="sidebar-link"
                  onClick={closeDrawer}
                >
                  <ShieldCheck size={18} aria-hidden="true" />
                  <span>Admin Dashboard</span>
                </Link>
              </li>
            )}

            {isAuthenticated && (
              <li>
                <button
                  type="button"
                  className="sidebar-link sidebar-logout-btn"
                  onClick={handleLogout}
                >
                  <LogOut size={18} aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </li>
            )}
          </ul>
        </nav>
      </aside>
    </>
  );

  return (
    <div className="sidebar-wrapper">
      <button
        type="button"
        className="sidebar-trigger"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
      >
        <Menu size={20} aria-hidden="true" />
      </button>

      {typeof document !== "undefined"
        ? createPortal(drawerLayer, document.body)
        : drawerLayer}
    </div>
  );
}
