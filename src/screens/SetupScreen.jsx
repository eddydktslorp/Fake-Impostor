import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AVATARS, LIMITS } from "../game/constants.js";
import {
  clamp,
  getSetupIssue,
  maxImpostors,
} from "../game/rules.js";
import GameTab from "./setup/GameTab.jsx";
import PlayersTab from "./setup/PlayersTab.jsx";
import WordsTab from "./setup/WordsTab.jsx";

const TABS = [
  { id: "game", label: "🎮 Juego" },
  { id: "players", label: "👥 Jugadores" },
  { id: "words", label: "📦 Palabras" },
];

export const SetupScreen = memo(function SetupScreen({
  config,
  setConfig,
  players,
  setPlayers,
  packages,
  setPackages,
  onBack,
  onStart,
}) {
  const [tab, setTab] = useState("game");
  const screenRef = useRef(null);
  const maxImp = maxImpostors(players.length);
  const resetScroll = useCallback(() => {
    screenRef.current?.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (config.numImpostores > maxImp) {
      setConfig((previous) => ({
        ...previous,
        numImpostores: maxImp,
      }));
    }
  }, [config.numImpostores, maxImp, setConfig]);

  const resizePlayers = useCallback(
    (rawCount) => {
      const count = clamp(
        rawCount,
        LIMITS.minPlayers,
        LIMITS.maxPlayers,
      );
      setPlayers((previous) => {
        if (count <= previous.length) {
          return previous.slice(0, count);
        }
        return [
          ...previous,
          ...Array.from(
            { length: count - previous.length },
            (_, index) => {
              const id = previous.length + index;
              return {
                id,
                nombre: `Jugador ${id + 1}`,
                isDefault: true,
                color: AVATARS[id % AVATARS.length],
              };
            },
          ),
        ];
      });
    },
    [setPlayers],
  );

  const setupIssue = useMemo(
    () =>
      getSetupIssue({
        config,
        players,
        packages,
      }),
    [config, players, packages],
  );

  const selectTab = (nextTab) => {
    if (nextTab === tab) return;
    setTab(nextTab);
    resetScroll();
  };

  return (
    <div
      ref={screenRef}
      className="screen setup-screen"
      style={{
        paddingBottom: 170,
      }}
    >
      <div
        className="content"
        style={{ position: "relative", zIndex: 1 }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding:
              "calc(20px + env(safe-area-inset-top)) 0 18px",
          }}
        >
          <button
            type="button"
            className="btn-sq"
            aria-label="Volver al inicio"
            onClick={onBack}
            style={{ fontSize: 17 }}
          >
            ←
          </button>
          <h2
            style={{
              fontFamily: "var(--serif)",
              fontSize: 30,
              fontStyle: "italic",
            }}
          >
            Preparación
          </h2>
        </div>
        <div
          className="tab-bar setup-tabs"
          role="tablist"
          aria-label="Secciones de preparación"
          style={{ marginBottom: 18 }}
        >
          {TABS.map((item) => (
            <button
              type="button"
              key={item.id}
              role="tab"
              aria-selected={tab === item.id}
              className={`tab${tab === item.id ? " on" : ""}`}
              onClick={() => selectTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div
          role="tabpanel"
          aria-label={
            TABS.find((item) => item.id === tab)?.label
          }
        >
          {tab === "game" && (
            <GameTab
              config={config}
              setConfig={setConfig}
              playerCount={players.length}
            />
          )}
          {tab === "players" && (
            <PlayersTab
              players={players}
              setPlayers={setPlayers}
              onCountChange={resizePlayers}
            />
          )}
          {tab === "words" && (
            <WordsTab
              packages={packages}
              setPackages={setPackages}
              onResetScroll={resetScroll}
            />
          )}
        </div>

      </div>

      <div
        className="bottom-bar setup-bottom-bar"
        style={{
          flexDirection: "column",
          alignItems: "center",
          gap: 8,
        }}
      >
        {setupIssue && (
          <div
            role="alert"
            style={{
              width: "100%",
              maxWidth: 460,
              padding: "10px 14px",
              borderRadius: 12,
              border: "1px solid var(--imp-border)",
              background: "rgba(52,13,25,.95)",
              color: "#fecaca",
              fontSize: 12,
              lineHeight: 1.4,
              textAlign: "center",
            }}
          >
            ⚠ {setupIssue}
          </div>
        )}
        <button
          type="button"
          className="btn btn-success w100"
          style={{
            maxWidth: 460,
            fontSize: 19,
            padding: "16px",
          }}
          disabled={Boolean(setupIssue)}
          onClick={onStart}
        >
          🚀 &nbsp;Empezar juego
        </button>
      </div>
    </div>
  );
});
