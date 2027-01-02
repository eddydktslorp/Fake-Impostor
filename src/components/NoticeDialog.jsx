import { useEffect } from "react";
import { createPortal } from "react-dom";

export function NoticeDialog({ title, message, onClose }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () =>
      window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return createPortal(
    <div className="exit-backdrop" onClick={onClose}>
      <div
        className="a-pop card-glass exit-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notice-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div style={{ fontSize: 48 }} aria-hidden="true">
          🔒
        </div>
        <div>
          <h3
            id="notice-dialog-title"
            style={{
              fontFamily: "var(--serif)",
              fontSize: 24,
              fontStyle: "italic",
              marginBottom: 6,
            }}
          >
            {title}
          </h3>
          <p style={{ fontSize: 14, color: "var(--ink-2)" }}>
            {message}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary w100"
          style={{ fontSize: 16 }}
          onClick={onClose}
          autoFocus
        >
          Entendido
        </button>
      </div>
    </div>,
    document.body,
  );
}
