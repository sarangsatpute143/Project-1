import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  CircleUserRound,
  Headset,
  Truck,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import UserMenu from "./UserMenu";

export default function LoginMenu() {
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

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

  // If user is logged in, show UserMenu (Profile, Orders, Cart, Checkout, Wishlist, Logout)
  if (isAuthenticated) {
    return <UserMenu />;
  }

  // If user is logged out, show Login button with guest dropdown
  return (
    <div className="login-menu-wrapper" ref={menuRef}>
      <div className="guest-login-group">
        <Link to="/login" className="login-link-btn">
          <CircleUserRound size={18} />
          <span>Login</span>
        </Link>
        <button
          type="button"
          className="chevron-btn"
          aria-expanded={isOpen}
          aria-label="Toggle guest menu"
          onClick={() => setIsOpen((prev) => !prev)}
        >
          {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {isOpen && (
        <nav className="login-dropdown-card" aria-label="Guest options">
          <div className="dropdown-signup-header">
            <span>New customer?</span>
            <Link
              to="/register"
              className="signup-link"
              onClick={() => setIsOpen(false)}
            >
              Sign Up
            </Link>
          </div>

          <hr className="dropdown-divider" />

          <ul className="dropdown-list">
            <li>
              <Link
                to="/contact"
                className="dropdown-item"
                onClick={() => setIsOpen(false)}
              >
                <Headset size={16} />
                <span>24x7 Customer Care</span>
              </Link>
            </li>
            <li>
              <Link
                to="/shipping"
                className="dropdown-item"
                onClick={() => setIsOpen(false)}
              >
                <Truck size={16} />
                <span>Shipping &amp; Delivery</span>
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
