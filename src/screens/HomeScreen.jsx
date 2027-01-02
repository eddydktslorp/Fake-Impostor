import { memo } from "react";
import { GhostLogo } from "../components/ui.jsx";
import {
  APP_VERSION,
  MODES,
  MODES_BY_ID,
} from "../game/constants.js";
import { useStudio } from "../studio/studioTheme.js";

export const HomeScreen = memo(function HomeScreen({
  onPlay,
  onSetup,
  onOpenPreferences,
  updater,
  config,
  playerCount,
}) {
  const studio = useStudio();
  const currentMode = MODES_BY_ID[config.modo] ?? MODES[0];
  const modeName =
    config.modo === "random" &&
    config.randTotalmenteAleatorio
      ? "Aleatorio total"
      : currentMode.nom;
  const minutes = Math.floor(config.tiempoDebate / 60);
  const seconds = String(config.tiempoDebate % 60).padStart(
    2,
    "0",
  );

  return (
    <div
      className="screen"
      style={{
        minHeight: "100%",
      }}
    >
      <div
        className="home-content"
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          maxWidth: 380,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div
          className="a-float home-logo"
          style={{ marginBottom: 22 }}
        >
          <GhostLogo size={96} color="#7c6dfa" />
        </div>
        <h1
          className="a-fadeUp home-title"
          style={{
            fontFamily: "var(--serif)",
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
          className="a-fadeUp home-tagline"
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
        {updater?.release && updater.status !== "up-to-date" && (
          <button
            type="button"
            className="home-update-banner"
            onClick={onOpenPreferences}
          >
            ⬇️ Nueva versión v{updater.release.latestVersion} disponible
          </button>
        )}
        <div
          className="a-fadeUp home-modes"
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
          className="a-fadeUp home-actions"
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
          <button
            type="button"
            className="btn btn-ghost w100"
            style={{ fontSize: 16, padding: "14px" }}
            onClick={onOpenPreferences}
          >
            🛠️ &nbsp;Ajustes y apoyo
          </button>
          <p className="home-meta">
            Partida guardada: {currentMode.ico} {modeName} ·{" "}
            {playerCount} jugadores · {minutes}:{seconds}
          </p>
          <p className="home-studio-tag">Estudio {studio.name}</p>
        </div>
      </div>
      <div className="version-tag">v{APP_VERSION}</div>
    </div>
  );
});
