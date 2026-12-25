import { memo, useMemo } from "react";
import { Stepper, Toggle } from "../../components/ui.jsx";
import {
  CHAOS_ROLE_OPTIONS,
  LIMITS,
  MODES,
  MODES_BY_ID,
  PLAYABLE_MODES,
  RANDOM_EXTRA_MODES,
  RANDOM_ROLE_OPTIONS,
} from "../../game/constants.js";
import {
  clamp,
  getCandidateModes,
  getRolePlan,
  maxImpostors,
  maxWhitesFor,
  normalizeRandomModes,
} from "../../game/rules.js";

const RoleOptionsPanel = memo(function RoleOptionsPanel({
  title,
  color,
  options,
  config,
  setConfig,
}) {
  return (
    <div
      className="card-glass a-fadeUp"
      style={{
        animationDelay: ".03s",
        border: `1px solid ${color}35`,
        background: `linear-gradient(145deg,${color}12,${color}06)`,
        boxShadow: `0 4px 32px ${color}12,inset 0 1px 0 ${color}18`,
      }}
    >
      <p
        className="lbl-gradient"
        style={{
          background: `linear-gradient(90deg,${color},${color}aa,${color}55)`,
        }}
      >
        {title}
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {options.map((option) => (
          <div key={option.key} className="role-row">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <span
                style={{
                  fontSize: 18,
                  width: 28,
                  textAlign: "center",
                }}
                aria-hidden="true"
              >
                {option.ico}
              </span>
              <div>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: 14,
                    color: "var(--ink)",
                  }}
                >
                  {option.label}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: "var(--ink-3)",
                    marginTop: 1,
                  }}
                >
                  {option.help}
                </div>
              </div>
            </div>
            <Toggle
              value={Boolean(config[option.key])}
              label={option.label}
              onChange={(value) =>
                setConfig((previous) => ({
                  ...previous,
                  [option.key]: value,
                }))
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
});

const SETTING_TOGGLES = [
  {
    key: "ordenAleatorio",
    label: "🎲 Turno aleatorio",
    help: "Mezcla el orden de revelado de cartas",
  },
  {
    key: "debateOrdenAleatorio",
    label: "💬 Debate aleatorio",
    help: "Mezcla el orden de intervención",
  },
  {
    key: "mostrarPista",
    label: "💡 Pista al impostor",
    help: "El impostor ve una palabra relacionada",
  },
];

function GameTab({ config, setConfig, playerCount }) {
  const maxImp = maxImpostors(playerCount);
  const impostorCount = clamp(
    config.numImpostores,
    1,
    maxImp,
  );
  const isChaos = config.modo === "chaos";
  const isRandom = config.modo === "random";
  const totalRandom =
    isRandom && Boolean(config.randTotalmenteAleatorio);
  const randomModes = normalizeRandomModes(
    config.randModosActivos,
  );

  const possibleModes = useMemo(
    () => getCandidateModes(config, playerCount),
    [config, playerCount],
  );
  const plans = possibleModes.map((mode) =>
    getRolePlan(config, mode, isRandom),
  );
  const hasWhites = !totalRandom && plans.some((plan) => plan.whites);
  const hasBlind =
    !totalRandom &&
    plans.some((plan) => plan.blindImpostors);

  const maxWhites = hasWhites
    ? Math.max(
        0,
        ...possibleModes.map((mode) => {
          const plan = getRolePlan(config, mode, isRandom);
          return plan.whites
            ? maxWhitesFor(
                playerCount,
                impostorCount,
                plan.detective,
              )
            : 0;
        }),
      )
    : 0;
  const safeWhites = Math.max(
    1,
    Math.min(config.numBlancos, maxWhites),
  );

  const toggleRandomMode = (modeId) => {
    setConfig((previous) => {
      const current = normalizeRandomModes(
        previous.randModosActivos,
      );
      const next = current.includes(modeId)
        ? current.filter((mode) => mode !== modeId)
        : [...current, modeId];
      if (!next.length) return previous;
      return {
        ...previous,
        randModosActivos: PLAYABLE_MODES.filter((mode) =>
          next.includes(mode),
        ),
      };
    });
  };

  const showRandomRoleOptions =
    isRandom &&
    !totalRandom &&
    randomModes.some((mode) =>
      RANDOM_EXTRA_MODES.includes(mode),
    );
  const selectedMode = MODES_BY_ID[config.modo];
  const allImpostorsBlind =
    !totalRandom &&
    possibleModes.length > 0 &&
    possibleModes.every(
      (mode) =>
        getRolePlan(config, mode, isRandom)
          .blindImpostors,
    );
  const visibleSettings = SETTING_TOGGLES.filter(
    (setting) =>
      setting.key !== "mostrarPista" ||
      !allImpostorsBlind,
  );
  const someRandomModesSkipped =
    isRandom &&
    !totalRandom &&
    possibleModes.length < randomModes.length;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 14,
      }}
    >
      <div className="card-glass a-fadeUp">
        <p className="lbl">Modo de juego</p>
        <div
          className="mode-grid"
          role="group"
          aria-label="Modo de juego"
        >
          {MODES.map((mode) => {
            const selected = config.modo === mode.id;
            return (
              <button
                type="button"
                key={mode.id}
                className={`mode-card${selected ? " sel" : ""}`}
                aria-pressed={selected}
                onClick={() =>
                  setConfig((previous) => ({
                    ...previous,
                    modo: mode.id,
                  }))
                }
              >
                <span className="mode-card-head">
                  <span
                    className="mode-card-ico"
                    aria-hidden="true"
                  >
                    {mode.ico}
                  </span>
                  <span className="mode-card-name">
                    {mode.nom}
                  </span>
                  {selected && (
                    <span
                      className="mode-card-check"
                      aria-hidden="true"
                    >
                      ✓
                    </span>
                  )}
                </span>
                <span className="mode-card-desc">
                  {mode.desc}
                </span>
              </button>
            );
          })}
        </div>
        {selectedMode && (
          <div
            className="mode-detail"
            aria-live="polite"
          >
            <span aria-hidden="true">
              {selectedMode.ico}
            </span>
            <p>{selectedMode.det}</p>
          </div>
        )}
      </div>

      {isChaos && (
        <RoleOptionsPanel
          title="🔥 Roles del Caos"
          color="#ff4f6e"
          options={CHAOS_ROLE_OPTIONS}
          config={config}
          setConfig={setConfig}
        />
      )}
      {isChaos &&
        !config.caosDetective &&
        !config.caosBlancos &&
        !config.caosImpostorCiego && (
          <p className="inline-note">
            Caos sin roles especiales equivale a Clásico.
            Activa al menos uno para variar la ronda.
          </p>
        )}

      {isRandom && (
        <div
          className="card-glass a-fadeUp"
          style={{
            animationDelay: ".03s",
            border: "1px solid rgba(176,109,255,.38)",
            background:
              "linear-gradient(145deg,rgba(176,109,255,.12),rgba(176,109,255,.05))",
          }}
        >
          <p
            className="lbl-gradient"
            style={{
              background:
                "linear-gradient(90deg,#b06dff,#b06dffaa,#b06dff55)",
            }}
          >
            🎲 Configuración Aleatorio
          </p>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div className="role-row">
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  ⚡ Totalmente aleatorio
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: "var(--ink-3)",
                    marginTop: 1,
                  }}
                >
                  Elige modo, impostores, roles, orden y pistas al azar
                </div>
              </div>
              <Toggle
                value={totalRandom}
                label="Totalmente aleatorio"
                onChange={(value) =>
                  setConfig((previous) => ({
                    ...previous,
                    randTotalmenteAleatorio: value,
                  }))
                }
              />
            </div>

            {!totalRandom && (
              <>
                <div className="sep" />
                <div>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 14,
                      marginBottom: 8,
                    }}
                  >
                    Modos que puede elegir
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                    }}
                  >
                    {PLAYABLE_MODES.map((modeId) => {
                      const mode = MODES_BY_ID[modeId];
                      const active =
                        randomModes.includes(modeId);
                      return (
                        <button
                          type="button"
                          key={modeId}
                          className={`random-mode-row${
                            active ? " active" : ""
                          }`}
                          aria-pressed={active}
                          onClick={() =>
                            toggleRandomMode(modeId)
                          }
                        >
                          <span
                            style={{ fontSize: 16 }}
                            aria-hidden="true"
                          >
                            {mode?.ico}
                          </span>
                          <span
                            style={{
                              fontWeight: 600,
                              fontSize: 14,
                              flex: 1,
                              color: active
                                ? "var(--ink)"
                                : "var(--ink-2)",
                            }}
                          >
                            {mode?.nom}
                          </span>
                          <span
                            className="random-mode-check"
                            aria-hidden="true"
                          >
                            {active ? "✓" : ""}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {someRandomModesSkipped && (
                    <p className="inline-note">
                      Los modos que no caben con los jugadores
                      actuales se omitirán al sortear.
                    </p>
                  )}
                </div>
                {showRandomRoleOptions && (
                  <>
                    <div className="sep" />
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 14,
                        marginBottom: 4,
                      }}
                    >
                      Si sale Caos o Ciego
                    </div>
                    {RANDOM_ROLE_OPTIONS.map((option) => (
                      <div
                        key={option.key}
                        className="role-row"
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <span
                            style={{
                              fontSize: 18,
                              width: 28,
                              textAlign: "center",
                            }}
                            aria-hidden="true"
                          >
                            {option.ico}
                          </span>
                          <div>
                            <div
                              style={{
                                fontWeight: 600,
                                fontSize: 13,
                              }}
                            >
                              {option.label}
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                color: "var(--ink-3)",
                                marginTop: 1,
                              }}
                            >
                              {option.help}
                            </div>
                          </div>
                        </div>
                        <Toggle
                          value={Boolean(config[option.key])}
                          label={option.label}
                          onChange={(value) =>
                            setConfig((previous) => ({
                              ...previous,
                              [option.key]: value,
                            }))
                          }
                        />
                      </div>
                    ))}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <div
        className="card-glass a-fadeUp"
        style={{ animationDelay: ".06s" }}
      >
        <p className="lbl">Configuración</p>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 15,
          }}
        >
          {!totalRandom && (
            <>
              <div className="setting-row">
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>
                    🔴 Impostores
                  </div>
                  <div style={smallHintStyle}>
                    Máximo: {maxImp}
                  </div>
                </div>
                <Stepper
                  value={impostorCount}
                  label="número de impostores"
                  onChange={(value) =>
                    setConfig((previous) => ({
                      ...previous,
                      numImpostores: value,
                    }))
                  }
                  min={1}
                  max={maxImp}
                />
              </div>
              <div className="sep" />
            </>
          )}

          {hasWhites && (
            <>
              <div className="setting-row">
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>
                    ⬜ Jugadores Blancos
                  </div>
                  <div style={smallHintStyle}>
                    Mín. 2 civiles garantizados
                  </div>
                </div>
                <Stepper
                  value={safeWhites}
                  label="número de jugadores blancos"
                  onChange={(value) =>
                    setConfig((previous) => ({
                      ...previous,
                      numBlancos: value,
                    }))
                  }
                  min={1}
                  max={Math.max(1, maxWhites)}
                />
              </div>
              <div className="sep" />
            </>
          )}

          {hasBlind && (
            <>
              <div className="setting-row">
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>
                    🙈 Ciegos: misma palabra
                  </div>
                  <div style={smallHintStyle}>
                    ¿Todos los ciegos ven la misma alterna?
                  </div>
                </div>
                <Toggle
                  value={Boolean(config.ciegoPalabraUnica)}
                  label="Todos los impostores ciegos reciben la misma palabra"
                  onChange={(value) =>
                    setConfig((previous) => ({
                      ...previous,
                      ciegoPalabraUnica: value,
                    }))
                  }
                />
              </div>
              <div className="sep" />
            </>
          )}

          <div className="setting-row">
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>
                ⏱ Debate (seg)
              </div>
              <div style={smallHintStyle}>
                Tiempo total de discusión
              </div>
            </div>
            <Stepper
              value={config.tiempoDebate}
              label="duración del debate en segundos"
              onChange={(value) =>
                setConfig((previous) => ({
                  ...previous,
                  tiempoDebate: value,
                }))
              }
              min={LIMITS.minDebateSeconds}
              max={LIMITS.maxDebateSeconds}
            />
          </div>

          {!totalRandom && (
            <>
              <div className="sep" />
              {visibleSettings.map((setting) => (
                <div
                  key={setting.key}
                  className="setting-row"
                >
                  <div>
                    <div
                      style={{ fontWeight: 700, fontSize: 15 }}
                    >
                      {setting.label}
                    </div>
                    <div style={smallHintStyle}>
                      {setting.help}
                    </div>
                  </div>
                  <Toggle
                    value={Boolean(config[setting.key])}
                    label={setting.label}
                    onChange={(value) =>
                      setConfig((previous) => ({
                        ...previous,
                        [setting.key]: value,
                      }))
                    }
                  />
                </div>
              ))}
            </>
          )}

          {totalRandom && (
            <p
              style={{
                fontSize: 12,
                color: "var(--ink-3)",
                textAlign: "center",
                padding: "4px 0",
              }}
            >
              El modo, los roles, los impostores, el orden y las
              pistas se sortearán al empezar.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

const smallHintStyle = {
  fontSize: 12,
  color: "var(--ink-3)",
  marginTop: 2,
};

export default memo(GameTab);
