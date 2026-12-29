import { Link, useLocation } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import "../../css/Header.css";
import CartLinkBadge from "./CartLinkBadge";
import LocationPicker from "./LocationPicker";
import LoginMenu from "./LoginMenu";
import NavBottom from "./NavBottom";
import SearchBar from "./Searchbar";
import SideBar from "./SideBar";

/**
 * Global sticky storefront header with MarketHub brand wordmark, location selector, search, and cart.
 */
export default function Header() {
  const { pathname } = useLocation();
  const searchResetKey =
    pathname === "/products" || pathname === "/shop" ? "catalog" : pathname;

  return (
    <header className="site-header">
      <div className="header-main">
        <SideBar />

        <Link to="/" className="header-logo" aria-label="MarketHub Home">
          <span className="header-brand-icon" aria-hidden="true">
            <ShoppingCart size={20} strokeWidth={2.4} />
          </span>
          <span className="header-brand-text">
            Market<span>Sarang</span>
          </span>
        </Link>

        <LocationPicker compact />
        <div className="header-search">
          <SearchBar key={searchResetKey} />
        </div>

        <div className="header-actions">
          <LoginMenu />
          <CartLinkBadge />
        </div>
      </div>

      <nav className="header-nav-bottom" aria-label="Product categories">
        <NavBottom />
      </nav>
    </header>
  );
}
