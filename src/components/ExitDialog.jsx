import { useEffect } from "react";
import { createPortal } from "react-dom";

export function ExitDialog({ onCancel, onConfirm }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () =>
      window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  return createPortal(
    <div className="exit-backdrop" onClick={onCancel}>
      <div
        className="a-pop card-glass exit-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exit-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div style={{ fontSize: 52 }} aria-hidden="true">
          👻
        </div>
        <div>
          <h3
            id="exit-dialog-title"
            style={{
              fontFamily: "var(--serif)",
              fontSize: 24,
              fontStyle: "italic",
              marginBottom: 6,
            }}
          >
            ¿Salir del juego?
          </h3>
          <p style={{ fontSize: 14, color: "var(--ink-2)" }}>
            Tu configuración y paquetes están guardados.
          </p>
        </div>
        <div
          style={{
            display: "flex",
            gap: 10,
            width: "100%",
          }}
        >
          <button
            type="button"
            className="btn btn-ghost"
            style={{ flex: 1, fontSize: 15 }}
            onClick={onCancel}
            autoFocus
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-danger"
            style={{ flex: 1, fontSize: 15 }}
            onClick={onConfirm}
          >
            Salir
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
