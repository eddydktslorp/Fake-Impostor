import { memo } from "react";
import {
  Avatar,
  Backdrop,
} from "../components/ui.jsx";
import { MODES_BY_ID } from "../game/constants.js";

export const ResultScreen = memo(function ResultScreen({
  civiliansWon,
  impostors,
  targetWord,
  voted,
  mode,
  wasRandom,
  onPlayAgain,
  compact,
}) {
  const severalImpostors = impostors.length > 1;
  const selectedMode = MODES_BY_ID[mode];

  return (
    <div
      className={`screen ${
        civiliansWon ? "res-civil" : "res-imp"
      }`}
      style={{
        justifyContent: "center",
        minHeight: "100%",
        padding: "28px 20px",
      }}
    >
      <Backdrop compact={compact} />
      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          maxWidth: 400,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 20,
        }}
      >
        <div className="a-spin" style={{ fontSize: 84 }}>
          {civiliansWon ? "🔵" : "🔴"}
        </div>
        <div
          className="a-fadeUp"
          style={{ textAlign: "center" }}
        >
          <h1
            style={{
              fontFamily: "var(--serif)",
              fontStyle: "italic",
              fontSize: 46,
              color: civiliansWon
                ? "var(--civil)"
                : "var(--imp)",
              textShadow: `0 0 44px ${
                civiliansWon
                  ? "var(--civil-glow)"
                  : "var(--imp-glow)"
              }`,
              marginBottom: 8,
            }}
          >
            {civiliansWon
              ? "¡Civiles Ganan!"
              : severalImpostors
                ? "¡Los Impostores Ganan!"
                : "¡El Impostor Gana!"}
          </h1>
          <p
            style={{
              color: "rgba(255,255,255,.55)",
              fontSize: 16,
            }}
          >
            {civiliansWon
              ? `Votaron a ${voted?.nombre ?? "un impostor"}`
              : severalImpostors
                ? "Los impostores sobrevivieron"
                : "El impostor sobrevivió"}
          </p>
        </div>

        {wasRandom && selectedMode && (
          <div
            className="card-glass w100 a-scaleIn"
            style={{
              textAlign: "center",
              background: "var(--rand-dim)",
              border: "1px solid var(--rand-border)",
              animationDelay: ".05s",
            }}
          >
            <p className="lbl">Modo que tocó esta ronda</p>
            <p style={{ fontSize: 22, fontWeight: 800 }}>
              {selectedMode.ico} {selectedMode.nom}
            </p>
          </div>
        )}

        <div
          className="card-glass w100 a-fadeUp"
          style={{
            textAlign: "center",
            animationDelay: ".1s",
            background: "rgba(255,255,255,.07)",
          }}
        >
          <p className="lbl">La palabra era</p>
          <p
            style={{
              fontFamily: "var(--serif)",
              fontStyle: "italic",
              fontSize: 40,
            }}
          >
            {targetWord}
          </p>
        </div>

        <div
          className="card-glass w100 a-fadeUp"
          style={{
            animationDelay: ".18s",
            background: "rgba(255,255,255,.07)",
          }}
        >
          <p className="lbl">
            {severalImpostors
              ? "Los impostores eran"
              : "El impostor era"}
          </p>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            {impostors.map((player) => (
              <div
                key={player.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  background: "var(--imp-dim)",
                  borderRadius: 12,
                  padding: "9px 14px",
                  border: "1px solid var(--imp-border)",
                }}
              >
                <Avatar player={player} size={36} />
                <span style={{ fontWeight: 700, fontSize: 15 }}>
                  {player.nombre}
                </span>
                <span aria-hidden="true">🔴</span>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary w100 a-fadeUp"
          style={{ fontSize: 19, animationDelay: ".26s" }}
          onClick={onPlayAgain}
        >
          🔄 &nbsp;Jugar de nuevo
        </button>
      </div>
    </div>
  );
});
