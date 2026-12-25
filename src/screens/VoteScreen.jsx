import {
  memo,
  useCallback,
  useRef,
  useState,
} from "react";
import {
  Avatar,
  Backdrop,
} from "../components/ui.jsx";

export const VoteScreen = memo(function VoteScreen({
  players,
  onConfirm,
  compact,
}) {
  const [selected, setSelected] = useState(null);
  const firedRef = useRef(false);

  const confirm = useCallback(() => {
    if (selected === null || firedRef.current) return;
    firedRef.current = true;
    onConfirm(selected);
  }, [onConfirm, selected]);

  return (
    <div
      className="screen"
      style={{
        background: "var(--void)",
        padding: "20px 16px 100px",
      }}
    >
      <Backdrop compact={compact} />
      <div
        className="content"
        style={{ position: "relative", zIndex: 1 }}
      >
        <div
          className="a-fadeDown"
          style={{
            textAlign: "center",
            padding: "18px 0 26px",
          }}
        >
          <h2
            style={{
              fontFamily: "var(--serif)",
              fontSize: 44,
              fontStyle: "italic",
            }}
          >
            Votación
          </h2>
          <p style={{ color: "var(--ink-2)", marginTop: 8 }}>
            ¿Quién crees que es el impostor?
          </p>
        </div>
        <div
          role="group"
          aria-label="Elige a quién votar"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3,1fr)",
            gap: 10,
          }}
        >
          {players.map((player, index) => {
            const chosen = selected === player.id;
            return (
              <button
                type="button"
                key={player.id}
                className={`vcell a-fadeUp${
                  chosen ? " sel" : ""
                }`}
                aria-pressed={chosen}
                style={{
                  animationDelay: `${Math.min(index, 8) * 0.055}s`,
                }}
                onClick={() => setSelected(player.id)}
              >
                <span
                  style={{
                    display: "inline-flex",
                    borderRadius: 20,
                    boxShadow: chosen
                      ? "0 0 0 3px var(--a),0 8px 26px var(--a-glow)"
                      : "none",
                  }}
                >
                  <Avatar player={player} size={62} />
                </span>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    textAlign: "center",
                    wordBreak: "break-word",
                    maxWidth: 80,
                    color: chosen
                      ? "var(--ink)"
                      : "var(--ink-2)",
                  }}
                >
                  {player.nombre}
                </span>
                {chosen && (
                  <span
                    className="a-pop"
                    style={{
                      fontSize: 16,
                      color: "var(--a)",
                    }}
                    aria-hidden="true"
                  >
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="bottom-bar">
        <button
          type="button"
          className="btn btn-danger w100"
          style={{
            maxWidth: 460,
            fontSize: 19,
            padding: "16px",
          }}
          disabled={selected === null}
          onClick={confirm}
        >
          ✅ &nbsp;Confirmar voto
        </button>
      </div>
    </div>
  );
});
