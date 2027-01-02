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

export const SCHEMA_VERSION = 3;
export const BACKUP_APP = "fake-impostor";
export const BACKUP_KIND = "respaldo";

const getStorage = () =>
  typeof window === "undefined" ? null : window.localStorage;

export function readStorage(key, fallback = null) {
  try {
    const raw = getStorage()?.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.setItem(key, JSON.stringify(value));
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

export function normalizeState(rawState) {
  const raw =
    rawState && typeof rawState === "object" ? rawState : {};
  const players = normalizePlayers(raw.players);
  const packages = normalizePackages(raw.packages);
  const config = normalizeConfig(raw.config, players.length);
  return { config, players, packages };
}

export function createEnvelope(state, savedAt = new Date().toISOString()) {
  const normalized = normalizeState(state);
  return {
    app: BACKUP_APP,
    kind: "estado",
    schemaVersion: SCHEMA_VERSION,
    savedAt,
    state: normalized,
  };
}

export function parseEnvelope(raw) {
  if (!raw) return null;
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.app !== BACKUP_APP) return null;
    if (
      !Number.isInteger(parsed.schemaVersion) ||
      parsed.schemaVersion < 1 ||
      parsed.schemaVersion > SCHEMA_VERSION
    ) {
      return null;
    }
    const source =
      parsed.state && typeof parsed.state === "object"
        ? parsed.state
        : parsed;
    return normalizeState(source);
  } catch {
    return null;
  }
}

/*
 * Las claves antiguas v2 se leen una sola vez. A partir de v3 todo el estado
 * vive en un único documento (escritura atómica por clave) y la versión
 * anterior válida queda como respaldo antes de cada guardado.
 */
export function loadGameState() {
  const storage = getStorage();
  if (!storage) return normalizeState({});

  const primaryRaw = storage.getItem(STORAGE_KEYS.state);
  const primary = parseEnvelope(primaryRaw);
  if (primary) return primary;

  const backupRaw = storage.getItem(STORAGE_KEYS.backup);
  const backup = parseEnvelope(backupRaw);
  if (backup) {
    writeEnvelope(backup, { keepBackup: true });
    return backup;
  }

  const legacyKeys = [
    STORAGE_KEYS.config,
    STORAGE_KEYS.players,
    STORAGE_KEYS.packages,
  ];
  const hasLegacy = legacyKeys.some(
    (key) => storage.getItem(key) !== null,
  );
  const migrated = normalizeState({
    config: readStorage(STORAGE_KEYS.config, null),
    players: readStorage(STORAGE_KEYS.players, null),
    packages: readStorage(STORAGE_KEYS.packages, null),
  });
  if (hasLegacy) {
    writeEnvelope(migrated, { keepBackup: true });
  }
  return migrated;
}

function writeEnvelope(state, { keepBackup = false } = {}) {
  const storage = getStorage();
  if (!storage) return null;
  const envelope = createEnvelope(state);
  try {
    if (!keepBackup) {
      const previous = storage.getItem(STORAGE_KEYS.state);
      if (parseEnvelope(previous)) {
        storage.setItem(STORAGE_KEYS.backup, previous);
      }
    }
    storage.setItem(STORAGE_KEYS.state, JSON.stringify(envelope));
    return envelope;
  } catch {
    return null;
  }
}

export function writeGameState(state) {
  if (!writeEnvelope(state)) return false;
  return true;
}

export function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function backupFileName(date = new Date()) {
  return `fake-impostor-respaldo-${localDateKey(date)}.json`;
}

export function createBackup(state, exportedAt = new Date().toISOString()) {
  const normalized = normalizeState(state);
  return {
    app: BACKUP_APP,
    kind: BACKUP_KIND,
    schemaVersion: SCHEMA_VERSION,
    exportedAt,
    data: normalized,
  };
}

export function serializeBackup(state, date = new Date()) {
  return JSON.stringify(
    createBackup(state, date.toISOString()),
    null,
    2,
  );
}

export function parseBackup(raw) {
  let parsed;
  try {
    parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return {
      ok: false,
      error: "El archivo no contiene un respaldo JSON válido.",
    };
  }
  if (!parsed || typeof parsed !== "object") {
    return {
      ok: false,
      error: "El archivo no contiene un respaldo JSON válido.",
    };
  }
  if (parsed.app !== BACKUP_APP || parsed.kind !== BACKUP_KIND) {
    return {
      ok: false,
      error: "El archivo no es un respaldo de Fake Impostor.",
    };
  }
  if (!Number.isInteger(parsed.schemaVersion) || parsed.schemaVersion < 1) {
    return {
      ok: false,
      error: "El respaldo no indica una versión de formato válida.",
    };
  }
  if (parsed.schemaVersion > SCHEMA_VERSION) {
    return {
      ok: false,
      error:
        "El respaldo pertenece a una versión más reciente de Fake Impostor.",
    };
  }
  if (!parsed.data || typeof parsed.data !== "object") {
    return {
      ok: false,
      error: "El respaldo no contiene datos de partida.",
    };
  }
  return {
    ok: true,
    state: normalizeState(parsed.data),
    exportedAt:
      typeof parsed.exportedAt === "string"
        ? parsed.exportedAt
        : null,
  };
}
