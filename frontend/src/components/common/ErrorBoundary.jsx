import { Component } from "react";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";

/**
 * Catches unexpected JavaScript rendering errors inside routes
 * and shows a friendly recovery screen instead of a blank page.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || "Something unexpected happened.",
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, message: "" });
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="sf-page sf-center-page">
          <section className="sf-card sf-error-card" role="alert">
            <span className="sf-error-icon" aria-hidden="true">
              <AlertTriangle size={32} />
            </span>
            <h1>Something went wrong</h1>
            <p className="sf-muted">{this.state.message}</p>

            <div className="sf-actions-row">
              <button
                type="button"
                className="sf-btn sf-btn-primary"
                onClick={this.handleReset}
              >
                <RefreshCw size={16} aria-hidden="true" />
                Try Again
              </button>
              <a href="/" className="sf-btn sf-btn-secondary">
                <Home size={16} aria-hidden="true" />
                Go to Home
              </a>
            </div>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
