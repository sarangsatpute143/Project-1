import { useRef } from "react";
import { AlertTriangle, X } from "lucide-react";
import useEscapeKey from "../../hooks/useEscapeKey";
import useFocusTrap from "../../hooks/useFocusTrap";

/**
 * Reusable confirmation dialog replacing native window.confirm.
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
    <div className="editor-overlay confirm-overlay">
      <section
        ref={modalRef}
        className="product-editor confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
      >
        <div className="editor-header">
          <div className="confirm-title-row">
            <span className={`confirm-icon confirm-icon-${tone}`}>
              <AlertTriangle size={20} />
            </span>
            <div>
              <h2 id="confirm-dialog-title">{title}</h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close confirmation dialog"
          >
            <X size={18} />
          </button>
        </div>

        <p id="confirm-dialog-message" className="confirm-message">
          {message}
        </p>

        <div className="editor-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            className={tone === "danger" ? "danger-button" : "primary-button"}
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
