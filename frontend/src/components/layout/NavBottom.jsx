import { Link, useLocation } from "react-router-dom";
import {
  Droplets,
  House,
  Laptop,
  Shirt,
  ShoppingBasket,
  Sofa,
  Store,
} from "lucide-react";
import "../../css/NavBottom.css";

const NAV_CATEGORIES = [
  {
    label: "Home",
    to: "/",
    category: null,
    tone: "home-root",
    icon: House,
  },
  {
    label: "Shop",
    to: "/products",
    category: null,
    tone: "shop",
    icon: Store,
  },
  {
    label: "Groceries",
    to: "/products?category=Groceries",
    category: "Groceries",
    tone: "groceries",
    icon: ShoppingBasket,
  },
  {
    label: "Fashion",
    to: "/products?category=Fashion",
    category: "Fashion",
    tone: "fashion",
    icon: Shirt,
  },
  {
    label: "Electronics",
    to: "/products?category=Electronics",
    category: "Electronics",
    tone: "electronics",
    icon: Laptop,
  },
  {
    label: "Home & Living",
    to: "/products?category=Home%20%26%20Living",
    category: "Home & Living",
    tone: "home",
    icon: Sofa,
  },
  {
    label: "Personal Care",
    to: "/products?category=Personal%20Care",
    category: "Personal Care",
    tone: "care",
    icon: Droplets,
  },
];

/**
 * Bottom category bar shown under the main site header.
 */
export default function NavBottom() {
  const { pathname, search } = useLocation();
  const activeCategory = new URLSearchParams(search).get("category");
  const isCatalogRoute = pathname === "/products" || pathname === "/shop";

  return (
    <ul className="nav-categories">
      {NAV_CATEGORIES.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.to === "/"
            ? pathname === "/"
            : item.category === null
              ? isCatalogRoute && !activeCategory
              : isCatalogRoute && activeCategory === item.category;

        return (
          <li key={item.label}>
            <Link
              to={item.to}
              className={isActive ? "nav-cat-link is-active" : "nav-cat-link"}
              aria-current={isActive ? "page" : undefined}
            >
              <span
                className={`nav-cat-icon nav-cat-icon--${item.tone}`}
                aria-hidden="true"
              >
                <Icon size={17} strokeWidth={2.1} />
              </span>
              <span className="nav-cat-label">{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
