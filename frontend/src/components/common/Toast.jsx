import { Check, X } from "lucide-react";
import { useToast } from "../../context/ToastContext";

/**
 * Floating toast banner displayed at the bottom-right (or full-width on mobile).
 */
export default function Toast() {
  const { message, clearToast } = useToast();

  if (message === "") {
    return null;
  }

  return (
    <div className="sf-toast" role="status" aria-live="polite">
      <Check size={17} aria-hidden="true" />
      <span>{message}</span>
      <button
        type="button"
        onClick={clearToast}
        aria-label="Dismiss notification"
      >
        <X size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
