import {
  Fragment,
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Backdrop } from "../components/ui.jsx";

const DebatesStrip = memo(function DebateStrip({ players }) {
  return (
    <div
      className="card-glass w100 a-fadeUp"
      style={{
        padding: "12px 16px",
        animationDelay: ".14s",
      }}
    >
      <p className="lbl" style={{ marginBottom: 10 }}>
        Orden del debate
      </p>
      <div className="dstrip">
        {players.map((player, index) => (
          <Fragment key={player.id}>
            <div className="dnode">
              <div
                className="dav"
                style={{ background: player.color }}
              >
                {index + 1}
              </div>
              <span className="dlabel">
                {player.isDefault
                  ? `J${player.id + 1}`
                  : player.nombre.slice(0, 5)}
              </span>
            </div>
            {index < players.length - 1 && (
              <div className="dline" />
            )}
          </Fragment>
        ))}
      </div>
    </div>
  );
});

const RADIUS = 62;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export const DebateScreen = memo(function DebateScreen({
  initialSeconds,
  players,
  debateOrder,
  onVote,
  compact,
}) {
  const [remaining, setRemaining] = useState(initialSeconds);
  const firedRef = useRef(false);
  const order = debateOrder ?? players;

  useEffect(() => {
    if (remaining <= 0) return undefined;
    const timer = setTimeout(
      () => setRemaining((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [remaining]);

  const voteNow = useCallback(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    onVote();
  }, [onVote]);

  useEffect(() => {
    if (remaining === 0) voteNow();
  }, [remaining, voteNow]);

  const safeTotal = Math.max(1, initialSeconds);
  const minutes = String(Math.floor(remaining / 60)).padStart(
    2,
    "0",
  );
  const seconds = String(remaining % 60).padStart(2, "0");
  const ratio = remaining / safeTotal;
  const urgent = ratio < 0.25;
  const color = urgent ? "var(--imp)" : "var(--a)";

  return (
    <div
      className="screen"
      style={{
        justifyContent: "center",
        minHeight: "100%",
        background: "var(--void)",
        padding: "24px 20px",
      }}
    >
      <div
        style={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          zIndex: 0,
          background:
            "radial-gradient(ellipse at 50% 10%,rgba(124,109,250,.2) 0%,transparent 55%)",
        }}
      />
      <Backdrop compact={compact} />
      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          maxWidth: 420,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 20,
        }}
      >
        <div
          className="a-fadeDown"
          style={{ textAlign: "center" }}
        >
          <h2
            style={{
              fontFamily: "var(--serif)",
              fontSize: 46,
              fontStyle: "italic",
            }}
          >
            Debate
          </h2>
          <p style={{ color: "var(--ink-2)", marginTop: 4 }}>
            ¡Discutid y encontrad al impostor!
          </p>
        </div>

        <div
          className="a-scaleIn"
          style={{
            position: "relative",
            width: 140,
            height: 140,
            animationDelay: ".08s",
          }}
        >
          <svg
            width="140"
            height="140"
            viewBox="0 0 140 140"
            role="img"
            aria-label={`Tiempo restante: ${minutes}:${seconds}`}
          >
            <circle
              className="timer-bg"
              cx="70"
              cy="70"
              r={RADIUS}
              strokeWidth="9"
            />
            <circle
              className="timer-ring"
              cx="70"
              cy="70"
              r={RADIUS}
              stroke={color}
              strokeWidth="9"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={
                CIRCUMFERENCE * (1 - Math.max(0, ratio))
              }
              style={{
                filter: `drop-shadow(0 0 10px ${color})`,
                transition:
                  "stroke-dashoffset .92s linear,stroke .3s",
                animation:
                  urgent && remaining <= 10
                    ? "tickDown .8s ease-in-out infinite"
                    : "none",
              }}
            />
          </svg>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span
              role="timer"
              aria-live="off"
              style={{
                fontFamily: "var(--sans)",
                fontSize: 34,
                fontWeight: 800,
                color: urgent ? "var(--imp)" : "var(--ink)",
                textShadow: urgent
                  ? "0 0 20px var(--imp-glow)"
                  : "none",
              }}
            >
              {minutes}:{seconds}
            </span>
            <span
              style={{
                fontSize: 11,
                color: "var(--ink-3)",
                marginTop: 1,
              }}
            >
              restante
            </span>
          </div>
        </div>

        <DebatesStrip players={order} />

        <button
          type="button"
          className="btn btn-danger w100 a-fadeUp"
          style={{ fontSize: 19, animationDelay: ".16s" }}
          onClick={voteNow}
        >
          🗳 &nbsp;Votar ahora
        </button>
      </div>
    </div>
  );
});
