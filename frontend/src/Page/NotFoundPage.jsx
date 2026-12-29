import { Link } from "react-router-dom";
import { ArrowLeft, Home } from "lucide-react";
import usePageTitle from "../hooks/usePageTitle";
import "../css/NotFoundPage.css";

export default function NotFoundPage() {
  usePageTitle("404 - Page Not Found");

  return (
    <main className="notfound-page">
      <section className="notfound-card">
        <span className="notfound-badge">404 - Page Not Found</span>
        <p className="notfound-code" aria-hidden="true">
          404
        </p>
        <h1 className="notfound-title">
          Looks like this page took a <em>little detour.</em>
        </h1>
        <p className="notfound-desc">
          The address may have changed or the page may no longer exist.
        </p>

        <div className="notfound-actions">
          <Link to="/" className="notfound-btn-primary">
            <Home size={18} aria-hidden="true" />
            <span>Back to MarketHub</span>
          </Link>
          <Link to="/products" className="notfound-btn-secondary">
            <ArrowLeft size={17} aria-hidden="true" />
            <span>Browse Products</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
