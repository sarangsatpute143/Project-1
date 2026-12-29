import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CircleUserRound,
  ChevronDown,
  ChevronUp,
  User,
  Package,
  ShoppingCart,
  CreditCard,
  Heart,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { isStaffUser } from "../../Admin/admin/adminPermissions";

export default function UserMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Logout method
  const handleLogout = () => {
    logout();
    setIsOpen(false);
    navigate("/");
  };

  const displayName = user?.name ? user.name.split(" ")[0] : "Account";

  return (
    <div className="login-menu-wrapper" ref={menuRef}>
      {/* 1. Account Button */}
      <button
        type="button"
        className="user-profile-btn"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <CircleUserRound size={18} />
        <span className="user-name">{displayName}</span>
        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {/* 2. Dropdown Menu */}
      {isOpen && (
        <div className="login-dropdown-card">
          {/* User Email Banner */}
          <div className="dropdown-user-header">
            <p className="welcome-text">Signed in as</p>
            <p className="user-email">{user?.email}</p>
          </div>

          <hr className="dropdown-divider" />

          {/* Account Links */}
          <ul className="dropdown-list">
            {/* My Profile */}
            <li>
              <Link
                to="/profile"
                className="dropdown-item"
                onClick={() => setIsOpen(false)}
              >
                <User size={16} />
                <span>My Profile</span>
              </Link>
            </li>

            {/* Orders */}
            <li>
              <Link
                to="/orders"
                className="dropdown-item"
                onClick={() => setIsOpen(false)}
              >
                <Package size={16} />
                <span>Orders</span>
              </Link>
            </li>

            {/* Cart */}
            <li>
              <Link
                to="/cart"
                className="dropdown-item"
                onClick={() => setIsOpen(false)}
              >
                <ShoppingCart size={16} />
                <span>Cart</span>
              </Link>
            </li>

            {/* Checkout */}
            <li>
              <Link
                to="/checkout"
                className="dropdown-item"
                onClick={() => setIsOpen(false)}
              >
                <CreditCard size={16} />
                <span>Checkout</span>
              </Link>
            </li>

            {/* Wishlist */}
            <li>
              <Link
                to="/wishlist"
                className="dropdown-item"
                onClick={() => setIsOpen(false)}
              >
                <Heart size={16} />
                <span>Wishlist</span>
              </Link>
            </li>

            {/* Admin Dashboard (Staff / Admin only) */}
            {isStaffUser(user) && (
              <li>
                <Link
                  to="/admin"
                  className="dropdown-item"
                  onClick={() => setIsOpen(false)}
                >
                  <ShieldCheck size={16} />
                  <span>Admin Dashboard</span>
                </Link>
              </li>
            )}
          </ul>

          <hr className="dropdown-divider" />

          <ul className="dropdown-list">
            {/* Logout (at the bottom) */}
            <li>
              <button
                type="button"
                onClick={handleLogout}
                className="dropdown-item logout-btn"
              >
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
