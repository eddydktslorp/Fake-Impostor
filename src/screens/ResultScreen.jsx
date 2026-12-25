import { memo } from "react";
import { Avatar } from "../components/ui.jsx";
import { MODES_BY_ID } from "../game/constants.js";
import { getPlayerLabel } from "../game/rules.js";

export const ResultScreen = memo(function ResultScreen({
  civiliansWon,
  impostors,
  targetWord,
  voted,
  mode,
  wasRandom,
  assignments,
  players,
  onPlayAgain,
  onChangeSetup,
}) {
  const severalImpostors = impostors.length > 1;
  const selectedMode = MODES_BY_ID[mode];
  const detective = players.find(
    (player) => assignments[player.id]?.rol === "detective",
  );
  const detectiveAlsoWhite = detective
    ? Boolean(assignments[detective.id]?.esBlancoDetective)
    : false;
  const whitePlayers = players.filter(
    (player) => assignments[player.id]?.rol === "white",
  );
  const blindImpostorIds = new Set(
    players
      .filter(
        (player) => assignments[player.id]?.rol === "blind",
      )
      .map((player) => player.id),
  );
  const hasSpecialRoles =
    Boolean(detective) || whitePlayers.length > 0;

  return (
    <div
      className={`screen ${
        civiliansWon ? "res-civil" : "res-imp"
      }`}
      style={{
        minHeight: "100%",
        padding:
          "calc(28px + env(safe-area-inset-top)) 20px calc(28px + env(safe-area-inset-bottom))",
      }}
    >
      <div
        className="centered-stack"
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
            className="result-title"
            style={{
              fontFamily: "var(--serif)",
              fontStyle: "italic",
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
              ? `Votaron a ${
                  voted
                    ? getPlayerLabel(voted)
                    : "un impostor"
                }`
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
                  {getPlayerLabel(player)}
                </span>
                {blindImpostorIds.has(player.id) ? (
                  <span className="result-role-tag">
                    🙈 Ciego
                  </span>
                ) : (
                  <span aria-hidden="true">🔴</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {hasSpecialRoles && (
          <div
            className="card-glass w100 a-fadeUp"
            style={{
              animationDelay: ".22s",
              background: "rgba(255,255,255,.07)",
            }}
          >
            <p className="lbl">Roles especiales</p>
            <div className="result-role-list">
              {detective && (
                <div className="result-role-chip">
                  <Avatar player={detective} size={36} />
                  <span style={{ fontWeight: 700, fontSize: 15 }}>
                    {getPlayerLabel(detective)}
                  </span>
                  <span className="result-role-tag">
                    {detectiveAlsoWhite
                      ? "🕵️ Detective + Blanco"
                      : "🕵️ Detective"}
                  </span>
                </div>
              )}
              {whitePlayers.map((player) => (
                <div
                  key={player.id}
                  className="result-role-chip"
                >
                  <Avatar player={player} size={36} />
                  <span style={{ fontWeight: 700, fontSize: 15 }}>
                    {getPlayerLabel(player)}
                  </span>
                  <span className="result-role-tag">
                    ⬜ Blanco
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div
          className="result-actions a-fadeUp"
          style={{ animationDelay: ".26s" }}
        >
          <button
            type="button"
            className="btn btn-primary w100"
            style={{ fontSize: 19 }}
            onClick={onPlayAgain}
          >
            🔄 &nbsp;Jugar otra vez
          </button>
          <button
            type="button"
            className="btn btn-ghost w100"
            style={{ fontSize: 15 }}
            onClick={onChangeSetup}
          >
            ⚙️ &nbsp;Cambiar configuración
          </button>
        </div>
      </div>
    </div>
  );
});
