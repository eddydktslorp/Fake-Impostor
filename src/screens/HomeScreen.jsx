import { memo } from "react";
import { Backdrop, GhostLogo } from "../components/ui.jsx";
import { APP_VERSION, MODES } from "../game/constants.js";

export const HomeScreen = memo(function HomeScreen({
  onPlay,
  onSetup,
  compact,
}) {
  return (
    <div
      className="screen"
      style={{
        justifyContent: "center",
        minHeight: "100%",
        background: "var(--void)",
      }}
    >
      <Backdrop compact={compact} />
      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          maxWidth: 380,
          padding: "0 24px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div className="a-float" style={{ marginBottom: 22 }}>
          <GhostLogo size={96} color="#7c6dfa" />
        </div>
        <h1
          className="a-fadeUp"
          style={{
            fontFamily: "var(--serif)",
            fontSize: 58,
            lineHeight: 0.95,
            textAlign: "center",
            marginBottom: 14,
            background:
              "linear-gradient(135deg,#fff 10%,#c4baff 52%,#ff4f6e 90%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Fake
          <br />
          <em>Impostor</em>
        </h1>
        <p
          className="a-fadeUp"
          style={{
            color: "var(--ink-2)",
            fontSize: 15,
            textAlign: "center",
            marginBottom: 28,
            animationDelay: ".08s",
          }}
        >
          Descubre quién miente entre vosotros
        </p>
        <div
          className="a-fadeUp"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 7,
            justifyContent: "center",
            marginBottom: 32,
            animationDelay: ".12s",
          }}
        >
          {MODES.map((mode) => (
            <span
              key={mode.id}
              className="bdg bdg-a"
              style={{ fontSize: 11 }}
            >
              {mode.ico} {mode.nom}
            </span>
          ))}
        </div>
        <div
          className="a-fadeUp"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 12,
            width: "100%",
            animationDelay: ".18s",
          }}
        >
          <button
            type="button"
            className="btn btn-primary w100 a-glow"
            style={{ fontSize: 22, padding: "18px 32px" }}
            onClick={onPlay}
          >
            🎮 &nbsp;JUGAR
          </button>
          <button
            type="button"
            className="btn btn-ghost w100"
            style={{ fontSize: 16, padding: "14px" }}
            onClick={onSetup}
          >
            ⚙️ &nbsp;Configurar partida
          </button>
        </div>
      </div>
      <div className="version-tag">v{APP_VERSION}</div>
    </div>
  );
});
