import { useRef } from "react";
import { AlertTriangle, X } from "lucide-react";
import useEscapeKey from "../../hooks/useEscapeKey";
import useFocusTrap from "../../hooks/useFocusTrap";

/**
 * Reusable accessible storefront confirmation modal (replaces native window.confirm).
 */
export default function ConfirmModal({
  isOpen,
  title = "Confirm Action",
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  busy = false,
  onConfirm,
  onCancel,
}) {
  const modalRef = useRef(null);
  useEscapeKey(isOpen && !busy, onCancel);
  useFocusTrap(isOpen, modalRef);

  if (!isOpen) return null;

  return (
    <div className="sf-modal-overlay">
      <section
        ref={modalRef}
        className="sf-card sf-modal-card sf-confirm-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="sf-confirm-title"
        aria-describedby="sf-confirm-message"
      >
        <div className="sf-confirm-head">
          <div className="sf-confirm-title-wrap">
            <span
              className={`sf-confirm-icon sf-confirm-icon--${tone}`}
              aria-hidden="true"
            >
              <AlertTriangle size={20} />
            </span>
            <h2 id="sf-confirm-title">{title}</h2>
          </div>

          <button
            type="button"
            className="sf-modal-close-btn"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close confirmation dialog"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p id="sf-confirm-message" className="sf-muted">
          {message}
        </p>

        <div className="sf-actions-row sf-confirm-actions">
          <button
            type="button"
            className="sf-btn sf-btn-secondary"
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            className={
              tone === "danger"
                ? "sf-btn sf-btn-danger"
                : "sf-btn sf-btn-primary"
            }
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? "Working..." : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
