import { memo, useCallback } from "react";
import { Avatar, Stepper } from "../../components/ui.jsx";
import { AVATARS, LIMITS } from "../../game/constants.js";

function PlayersTab({
  players,
  setPlayers,
  onCountChange,
}) {
  const removePlayer = useCallback(
    (id) => {
      setPlayers((previous) => {
        if (previous.length <= LIMITS.minPlayers) {
          return previous;
        }
        return previous
          .filter((player) => player.id !== id)
          .map((player, index) => ({
            ...player,
            id: index,
            nombre: player.isDefault
              ? `Jugador ${index + 1}`
              : player.nombre,
            color: AVATARS[index % AVATARS.length],
          }));
      });
    },
    [setPlayers],
  );

  const renamePlayer = useCallback(
    (id, rawValue) => {
      const value = rawValue.slice(0, LIMITS.maxNameLength);
      const isCustom = value.trim().length > 0;
      setPlayers((previous) =>
        previous.map((player) =>
          player.id === id
            ? {
                ...player,
                nombre: isCustom
                  ? value
                  : `Jugador ${id + 1}`,
                isDefault: !isCustom,
              }
            : player,
        ),
      );
    },
    [setPlayers],
  );

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <div className="card-glass a-fadeUp">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>
              👥 Jugadores
            </div>
            <div
              style={{
                fontSize: 12,
                color: "var(--ink-3)",
                marginTop: 2,
              }}
            >
              Entre {LIMITS.minPlayers} y {LIMITS.maxPlayers}
            </div>
          </div>
          <Stepper
            value={players.length}
            label="número de jugadores"
            onChange={onCountChange}
            min={LIMITS.minPlayers}
            max={LIMITS.maxPlayers}
          />
        </div>
      </div>

      {players.map((player, index) => (
        <div
          key={player.id}
          className="prow a-fadeUp"
          style={{
            animationDelay: `${Math.min(index, 8) * 0.04}s`,
          }}
        >
          <Avatar player={player} size={44} />
          <input
            className="inp"
            style={{ flex: 1 }}
            aria-label={`Nombre del jugador ${index + 1}`}
            placeholder={`Jugador ${index + 1}`}
            autoComplete="off"
            maxLength={LIMITS.maxNameLength}
            value={player.isDefault ? "" : player.nombre}
            onChange={(event) =>
              renamePlayer(player.id, event.target.value)
            }
          />
          <button
            type="button"
            className="btn-sq"
            aria-label={`Eliminar a ${player.nombre}`}
            style={{
              color: "var(--imp)",
              fontSize: 15,
              width: 38,
              height: 38,
              flexShrink: 0,
            }}
            disabled={players.length <= LIMITS.minPlayers}
            onClick={() => removePlayer(player.id)}
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

export default memo(PlayersTab);
