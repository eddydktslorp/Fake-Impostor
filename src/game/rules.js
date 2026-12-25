import {
  AVATARS,
  LIMITS,
  PLAYABLE_MODES,
  RANDOM_EXTRA_MODES,
} from "./constants.js";

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const UINT32_RANGE = 0x100000000;

const randomUint32 = () => {
  if (globalThis.crypto?.getRandomValues) {
    const buffer = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buffer);
    return buffer[0];
  }
  return Math.floor(Math.random() * UINT32_RANGE);
};

const randomIndex = (length) => {
  const limit = Math.floor(UINT32_RANGE / length) * length;
  let value = randomUint32();
  while (value >= limit) value = randomUint32();
  return value % length;
};

export const randomBool = () => randomIndex(2) === 0;

export const shuffle = (items) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = randomIndex(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export const pickRandom = (items) =>
  items[randomIndex(items.length)];

export const randomInt = (min, max) =>
  min + randomIndex(max - min + 1);

export const maxImpostors = (playerCount) =>
  Math.max(1, Math.floor(playerCount * 0.4));

export const maxWhitesFor = (playerCount, impostorCount, hasDetective) =>
  Math.max(0, playerCount - impostorCount - (hasDetective ? 3 : 2));

export const makePlayers = (count) =>
  Array.from({ length: count }, (_, index) => ({
    id: index,
    nombre: `Jugador ${index + 1}`,
    isDefault: true,
    color: AVATARS[index % AVATARS.length],
  }));

export const initialFor = (player) => {
  if (player.isDefault) return String(player.id + 1);
  const name = String(player.nombre ?? "").trim();
  const first = Array.from(name)[0] || "?";
  return first.toLocaleUpperCase("es");
};

export const getPlayerLabel = (player) =>
  player.isDefault
    ? player.nombre
    : `${player.nombre} #${player.id + 1}`;

export const cleanText = (value, maxLength = 120) => {
  const text = String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(text).slice(0, maxLength).join("");
};

export function cleanWords(rawWords) {
  if (!Array.isArray(rawWords)) return [];

  const words = [];
  const seen = new Set();

  for (const raw of rawWords) {
    const item =
      typeof raw === "string"
        ? { p: raw, h: [] }
        : raw && typeof raw === "object"
          ? raw
          : null;
    if (!item) continue;

    const word = cleanText(
      item.p ?? item.palabra ?? item.word ?? item.texto,
      LIMITS.maxWordLength,
    );
    if (!word) continue;

    const key = word.toLocaleLowerCase("es");
    if (seen.has(key)) continue;
    seen.add(key);

    const rawHints = item.h ?? item.pistas ?? item.hints;
    const hints = (Array.isArray(rawHints)
      ? rawHints
      : typeof rawHints === "string"
        ? [rawHints]
        : []
    )
      .map((hint) => cleanText(hint, LIMITS.maxHintLength))
      .filter(
        (hint, index, list) =>
          hint && list.indexOf(hint) === index,
      )
      .slice(0, LIMITS.maxHintsPerWord);

    words.push({ p: word, h: hints });
  }

  return words;
}

export function createPackageId(packages = []) {
  let id;
  do {
    id = `pkg-${Date.now().toString(36)}-${randomUint32()
      .toString(36)
      .slice(0, 6)}`;
  } while (packages.some((pack) => String(pack.id) === id));
  return id;
}

export function normalizeRandomModes(modes) {
  if (!Array.isArray(modes)) return [...PLAYABLE_MODES];
  const selected = PLAYABLE_MODES.filter((mode) => modes.includes(mode));
  return selected.length ? selected : [...PLAYABLE_MODES];
}

export function getRolePlan(config, mode, fromRandom = false) {
  const isChaos = mode === "chaos";
  const isBlind = mode === "blind";
  const useRandomFlags =
    fromRandom && RANDOM_EXTRA_MODES.includes(mode);

  return {
    detective:
      mode === "detective" ||
      (isChaos &&
        (useRandomFlags
          ? Boolean(config.randDetective)
          : Boolean(config.caosDetective))) ||
      (isBlind && useRandomFlags && Boolean(config.randDetective)),
    whites:
      mode === "white" ||
      (isChaos &&
        (useRandomFlags
          ? Boolean(config.randBlancos)
          : Boolean(config.caosBlancos))) ||
      (isBlind && useRandomFlags && Boolean(config.randBlancos)),
    blindImpostors:
      mode === "blind" ||
      (isChaos &&
        (useRandomFlags
          ? Boolean(config.randImpostorCiego)
          : Boolean(config.caosImpostorCiego))),
  };
}

export function getCandidateModes(config, playerCount) {
  const requested =
    config.modo === "random"
      ? config.randTotalmenteAleatorio
        ? [...PLAYABLE_MODES]
        : normalizeRandomModes(config.randModosActivos)
      : [config.modo];
  const fromRandom = config.modo === "random";
  const impostorCount =
    fromRandom && config.randTotalmenteAleatorio
      ? 1
      : clamp(config.numImpostores, 1, maxImpostors(playerCount));

  return requested.filter((mode, index) => {
    if (!PLAYABLE_MODES.includes(mode) || requested.indexOf(mode) !== index) {
      return false;
    }
    const plan = getRolePlan(config, mode, fromRandom);
    if (!plan.whites) return true;
    return maxWhitesFor(playerCount, impostorCount, plan.detective) >= 1;
  });
}

const getActiveWords = (packages) =>
  packages
    .filter((pack) => pack.activo && pack.palabras.length > 0)
    .flatMap((pack) => pack.palabras);

export function getSetupIssue({ config, players, packages }) {
  if (players.length < LIMITS.minPlayers) {
    return "Necesitas al menos 2 jugadores para empezar.";
  }

  const words = getActiveWords(packages);
  if (!words.length) {
    return "Activa al menos un paquete con palabras.";
  }

  const possibleModes = getCandidateModes(config, players.length);
  if (!possibleModes.length) {
    return "No hay espacio para todos los roles. Añade jugadores, reduce impostores o desactiva blancos.";
  }

  const needsBlind = possibleModes.some((mode) =>
    getRolePlan(config, mode, config.modo === "random").blindImpostors,
  );
  const distinctWords = new Set(
    words.map((word) => word.p.toLocaleLowerCase("es")),
  );
  if (needsBlind && distinctWords.size < 2) {
    return "Añade al menos dos palabras distintas para el modo ciego.";
  }

  return null;
}

export function buildRound({ players, config, packages }) {
  const activePackages = packages.filter(
    (pack) => pack.activo && pack.palabras.length > 0,
  );
  const wordPool = activePackages.flatMap(
    (pack) => pack.palabras,
  );
  if (!activePackages.length || !wordPool.length) return null;

  const playerCount = players.length;
  if (playerCount < LIMITS.minPlayers) return null;

  const isRandom = config.modo === "random";
  const totalRandom = isRandom && Boolean(config.randTotalmenteAleatorio);
  const effective = { ...config };

  if (totalRandom) {
    effective.numImpostores = randomInt(1, maxImpostors(playerCount));
    effective.ordenAleatorio = randomBool();
    effective.mostrarPista = randomBool();
    effective.ciegoPalabraUnica = randomBool();
    effective.debateOrdenAleatorio = randomBool();
    effective.randDetective = randomBool();
    effective.randBlancos = randomBool();
    effective.randImpostorCiego = randomBool();
  }

  const requestedModes = isRandom
    ? totalRandom
      ? [...PLAYABLE_MODES]
      : normalizeRandomModes(config.randModosActivos)
    : [config.modo];

  const candidateModes = requestedModes.filter((mode, index) => {
    if (!PLAYABLE_MODES.includes(mode) || requestedModes.indexOf(mode) !== index) {
      return false;
    }
    const plan = getRolePlan(effective, mode, isRandom);
    if (!plan.whites) return true;
    return (
      maxWhitesFor(
        playerCount,
        effective.numImpostores,
        plan.detective,
      ) >= 1
    );
  });
  if (!candidateModes.length) return null;

  const mode = isRandom ? pickRandom(candidateModes) : config.modo;
  const plan = getRolePlan(effective, mode, isRandom);
  const impostorCount = clamp(
    effective.numImpostores,
    1,
    maxImpostors(playerCount),
  );
  effective.numImpostores = impostorCount;

  const whiteCapacity = plan.whites
    ? maxWhitesFor(playerCount, impostorCount, plan.detective)
    : 0;
  if (plan.whites && whiteCapacity < 1) return null;

  const whiteCount = plan.whites
    ? totalRandom
      ? randomInt(1, whiteCapacity)
      : clamp(effective.numBlancos ?? 1, 1, whiteCapacity)
    : 0;
  effective.numBlancos = whiteCount;

  const chosenWord = pickRandom(wordPool);
  const targetWord = { p: chosenWord.p, h: chosenWord.h };
  const alternatives = wordPool.filter(
    (word) =>
      word.p.toLocaleLowerCase("es") !==
      targetWord.p.toLocaleLowerCase("es"),
  );
  const randomAlternative = () =>
    alternatives.length ? pickRandom(alternatives).p : "???";
  const sharedAlternative =
    plan.blindImpostors && effective.ciegoPalabraUnica
      ? randomAlternative()
      : null;

  const shuffledPlayers = shuffle(players);
  const impostorIds = new Set(
    shuffledPlayers.slice(0, impostorCount).map((player) => player.id),
  );
  const civilians = shuffledPlayers.slice(impostorCount);
  const whiteIds = new Set(
    shuffle(civilians)
      .slice(0, whiteCount)
      .map((player) => player.id),
  );
  const detectiveId =
    plan.detective && civilians.length
      ? pickRandom(civilians).id
      : null;

  const assignments = {};
  for (const player of shuffledPlayers) {
    if (impostorIds.has(player.id)) {
      if (plan.blindImpostors) {
        assignments[player.id] = {
          rol: "blind",
          mostrar:
            sharedAlternative ?? randomAlternative(),
        };
      } else {
        assignments[player.id] = {
          rol: "impostor",
          mostrar:
            effective.mostrarPista && targetWord.h.length
              ? pickRandom(targetWord.h)
              : null,
        };
      }
    } else if (player.id === detectiveId) {
      const alsoWhite = whiteIds.has(player.id);
      assignments[player.id] = {
        rol: "detective",
        mostrar: alsoWhite ? null : targetWord.p,
        pistaImpostor: targetWord.h.length
          ? pickRandom(targetWord.h)
          : "—",
        esBlancoDetective: alsoWhite,
      };
    } else if (whiteIds.has(player.id)) {
      assignments[player.id] = { rol: "white", mostrar: null };
    } else {
      assignments[player.id] = {
        rol: "civil",
        mostrar: targetWord.p,
      };
    }
  }

  return {
    mode,
    wasRandom: isRandom,
    targetWord,
    assignments,
    impostorIds: [...impostorIds],
    revealOrder: effective.ordenAleatorio
      ? shuffle(players)
      : [...players],
    debateOrder: effective.debateOrdenAleatorio
      ? shuffle(players)
      : [...players],
    debateWasShuffled: Boolean(
      effective.debateOrdenAleatorio,
    ),
    debateSeconds: effective.tiempoDebate,
  };
}
