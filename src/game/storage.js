import {
  AVATARS,
  BOOLEAN_CONFIG_KEYS,
  DEFAULT_BUILTIN_IDS,
  DEFAULT_PACKAGES,
  INITIAL_CONFIG,
  LIMITS,
  MODES,
  STORAGE_KEYS,
} from "./constants.js";
import {
  clamp,
  cleanText,
  cleanWords,
  createPackageId,
  makePlayers,
  maxImpostors,
  normalizeRandomModes,
} from "./rules.js";

const DEFAULT_PLAYER_COUNT = 5;

export function readStorage(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const cloneDefaultWords = (pack) =>
  pack.palabras.map((word) => ({
    p: word.p,
    h: [...word.h],
  }));

export function normalizePlayers(rawPlayers) {
  if (
    !Array.isArray(rawPlayers) ||
    rawPlayers.length < LIMITS.minPlayers
  ) {
    return makePlayers(DEFAULT_PLAYER_COUNT);
  }

  const count = clamp(
    rawPlayers.length,
    LIMITS.minPlayers,
    LIMITS.maxPlayers,
  );
  return Array.from({ length: count }, (_, index) => {
    const player =
      rawPlayers[index] && typeof rawPlayers[index] === "object"
        ? rawPlayers[index]
        : null;
    const rawName = cleanText(
      player?.nombre,
      LIMITS.maxNameLength,
    );
    const isDefault =
      player?.isDefault === true || !rawName;
    return {
      id: index,
      nombre: isDefault ? `Jugador ${index + 1}` : rawName,
      isDefault,
      color: AVATARS[index % AVATARS.length],
    };
  });
}

export function normalizeConfig(rawConfig, playerCount = DEFAULT_PLAYER_COUNT) {
  const raw =
    rawConfig && typeof rawConfig === "object"
      ? rawConfig
      : {};
  const config = {
    ...INITIAL_CONFIG,
    randModosActivos: [...INITIAL_CONFIG.randModosActivos],
  };

  if (MODES.some((mode) => mode.id === raw.modo)) {
    config.modo = raw.modo;
  }
  for (const key of BOOLEAN_CONFIG_KEYS) {
    if (typeof raw[key] === "boolean") {
      config[key] = raw[key];
    }
  }

  const impostors = Number(raw.numImpostores);
  const whites = Number(raw.numBlancos);
  const seconds = Number(raw.tiempoDebate);
  config.numImpostores = clamp(
    Number.isFinite(impostors)
      ? Math.round(impostors)
      : INITIAL_CONFIG.numImpostores,
    1,
    maxImpostors(playerCount),
  );
  config.numBlancos = clamp(
    Number.isFinite(whites)
      ? Math.round(whites)
      : INITIAL_CONFIG.numBlancos,
    1,
    LIMITS.maxWhites,
  );
  config.tiempoDebate = clamp(
    Number.isFinite(seconds)
      ? Math.round(seconds)
      : INITIAL_CONFIG.tiempoDebate,
    LIMITS.minDebateSeconds,
    LIMITS.maxDebateSeconds,
  );
  config.randModosActivos = normalizeRandomModes(
    raw.randModosActivos,
  );

  return config;
}

export function normalizePackages(rawPackages) {
  const source = Array.isArray(rawPackages)
    ? rawPackages.filter(
        (pack) => pack && typeof pack === "object",
      )
    : [];
  const packages = [];

  for (const fallback of DEFAULT_PACKAGES) {
    const saved = source.find(
      (pack) => String(pack.id) === fallback.id,
    );
    const words = saved
      ? cleanWords(saved.palabras ?? saved.words)
      : [];
    packages.push({
      id: fallback.id,
      nom:
        cleanText(
          saved?.nom ?? saved?.nombre,
          LIMITS.maxPackageNameLength,
        ) || fallback.nom,
      activo:
        typeof saved?.activo === "boolean"
          ? saved.activo
          : fallback.activo,
      builtin: true,
      palabras:
        words.length >= 2
          ? words
          : cloneDefaultWords(fallback),
    });
  }

  const usedIds = new Set(packages.map((pack) => pack.id));
  for (const saved of source) {
    const savedId = cleanText(saved.id, 64);
    if (DEFAULT_BUILTIN_IDS.has(savedId)) continue;

    const words = cleanWords(saved.palabras ?? saved.words);
    if (words.length < 2) continue;

    let id = savedId;
    if (!id || usedIds.has(id)) {
      id = createPackageId(packages);
    }
    usedIds.add(id);
    packages.push({
      id,
      nom:
        cleanText(
          saved.nom ?? saved.nombre,
          LIMITS.maxPackageNameLength,
        ) || "Paquete personalizado",
      activo:
        typeof saved.activo === "boolean" ? saved.activo : true,
      builtin: false,
      palabras: words,
    });
  }

  return packages;
}

export function loadGameState() {
  const players = normalizePlayers(
    readStorage(STORAGE_KEYS.players, null),
  );
  const packages = normalizePackages(
    readStorage(STORAGE_KEYS.packages, null),
  );
  const config = normalizeConfig(
    readStorage(STORAGE_KEYS.config, null),
    players.length,
  );
  return { config, players, packages };
}
