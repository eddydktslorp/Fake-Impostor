import {
  Fragment,
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

const DebatesStrip = memo(function DebateStrip({
  players,
  shuffled,
}) {
  return (
    <div
      className="card-glass w100 a-fadeUp"
      style={{
        padding: "12px 16px",
        animationDelay: ".14s",
      }}
    >
      <div className="debate-order-title">
        <p className="lbl" style={{ marginBottom: 10 }}>
          Orden del debate
        </p>
        {shuffled && (
          <span
            className="bdg bdg-a"
            style={{ fontSize: 10, marginBottom: 8 }}
          >
            🎲 Aleatorio
          </span>
        )}
      </div>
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
  deadline,
  totalSeconds,
  players,
  debateOrder,
  debateShuffled,
  onVote,
}) {
  const safeTotal = Math.max(1, totalSeconds);
  const [remaining, setRemaining] = useState(() =>
    deadline == null
      ? safeTotal
      : Math.max(
          0,
          Math.ceil((deadline - Date.now()) / 1000),
        ),
  );
  const firedRef = useRef(false);
  const order = debateOrder ?? players;

  useEffect(() => {
    if (deadline == null) return undefined;
    const update = () => {
      const next = Math.max(
        0,
        Math.ceil((deadline - Date.now()) / 1000),
      );
      setRemaining((value) => (value === next ? value : next));
    };
    update();
    if (Date.now() >= deadline) return undefined;
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [deadline]);

  const voteNow = useCallback(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    onVote();
  }, [onVote]);

  useEffect(() => {
    if (remaining === 0) voteNow();
  }, [remaining, voteNow]);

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
        minHeight: "100%",
        padding:
          "calc(24px + env(safe-area-inset-top)) 20px calc(24px + env(safe-area-inset-bottom))",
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
      <div
        className="centered-stack"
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

        <DebatesStrip
          players={order}
          shuffled={debateShuffled}
        />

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
