import { EXTRA_PACKAGES } from "./extraPackages.js";

export const APP_VERSION = "1.1.0";

export const STORAGE_KEYS = Object.freeze({
  config: "ei_cfg_v2",
  packages: "ei_paq_v2",
  players: "ei_jug_v2",
  state: "ei_estado_v3",
  backup: "ei_estado_v3_respaldo",
});

export const LIMITS = Object.freeze({
  minPlayers: 2,
  maxPlayers: 20,
  minDebateSeconds: 30,
  maxDebateSeconds: 600,
  maxWhites: 19,
  maxNameLength: 24,
  maxPackageNameLength: 40,
  maxWordLength: 40,
  maxHintLength: 80,
  maxHintsPerWord: 4,
});

export const MODES = Object.freeze([
  {
    id: "classic",
    ico: "🎯",
    nom: "Clásico",
    desc: "Los civiles debaten y votan al impostor.",
    det: "El impostor ve una pista relacionada, no la palabra real.",
  },
  {
    id: "detective",
    ico: "🕵️",
    nom: "Detective",
    desc: "Un civil especial conoce la pista del impostor.",
    det: "Debe guiar sin revelar que sabe demasiado.",
  },
  {
    id: "blind",
    ico: "🙈",
    nom: "Impostor Ciego",
    desc: "El impostor NO sabe que lo es.",
    det: "Recibe una palabra distinta. ¡Sobrevive sin saberlo!",
  },
  {
    id: "white",
    ico: "⬜",
    nom: "Modo Blanco",
    desc: "Algunos jugadores no reciben palabra.",
    det: "Al menos 2 civiles siempre saben la palabra.",
  },
  {
    id: "chaos",
    ico: "🔥",
    nom: "Caos",
    desc: "Combina roles: detective, blancos, impostores ciegos.",
    det: "Personaliza qué roles activas. Máxima confusión.",
  },
  {
    id: "random",
    ico: "🎲",
    nom: "Aleatorio",
    desc: "El modo se elige al azar sin que nadie lo sepa.",
    det: "Al final de la ronda se revela qué modo tocó.",
  },
]);

export const PLAYABLE_MODES = Object.freeze([
  "classic",
  "detective",
  "blind",
  "white",
  "chaos",
]);

export const MODES_BY_ID = Object.freeze(
  Object.fromEntries(MODES.map((mode) => [mode.id, mode])),
);

export const AVATARS = Object.freeze([
  "linear-gradient(135deg,#6366f1,#8b5cf6)",
  "linear-gradient(135deg,#ec4899,#f472b6)",
  "linear-gradient(135deg,#f59e0b,#fbbf24)",
  "linear-gradient(135deg,#10b981,#34d399)",
  "linear-gradient(135deg,#3b82f6,#60a5fa)",
  "linear-gradient(135deg,#ef4444,#f87171)",
  "linear-gradient(135deg,#14b8a6,#2dd4bf)",
  "linear-gradient(135deg,#f97316,#fb923c)",
  "linear-gradient(135deg,#8b5cf6,#a78bfa)",
  "linear-gradient(135deg,#06b6d4,#67e8f9)",
]);

export const ROLE_CONFIG = Object.freeze({
  civil: {
    bg: "civil",
    ico: "🔵",
    lbl: "CIVIL",
    txt: "¡Eres Civil!",
    col: "var(--civil)",
    glow: "var(--civil-glow)",
  },
  impostor: {
    bg: "impostor",
    ico: "🔴",
    lbl: "IMPOSTOR",
    txt: "¡Eres el Impostor!",
    col: "var(--imp)",
    glow: "var(--imp-glow)",
  },
  blind: {
    bg: "blind",
    ico: "🔵",
    lbl: "CIVIL",
    txt: "¡Eres Civil!",
    col: "var(--civil)",
    glow: "var(--civil-glow)",
  },
  detective: {
    bg: "detective",
    ico: "🕵️",
    lbl: "DETECTIVE",
    txt: "¡Eres el Detective!",
    col: "var(--det)",
    glow: "var(--det-glow)",
  },
  white: {
    bg: "white",
    ico: "⬜",
    lbl: "JUGADOR BLANCO",
    txt: "¡Eres el Blanco!",
    col: "var(--blanc)",
    glow: "rgba(212,212,245,.45)",
  },
});

export const DEFAULT_PACKAGES = Object.freeze([
  {
    id: "comida",
    nom: "🍕 Comida",
    activo: true,
    builtin: true,
    palabras: [
      { p: "Pizza", h: ["Redonda", "Horno", "Queso fundido", "Italia"] },
      { p: "Sushi", h: ["Japón", "Algas", "Arroz", "Pescado crudo"] },
      { p: "Tacos", h: ["México", "Tortilla", "Calle", "Salsa picante"] },
      {
        p: "Hamburguesa",
        h: ["Pan redondo", "Parrilla", "Americana", "Ketchup"],
      },
      { p: "Pasta", h: ["Fideos", "Al dente", "Salsa", "Italia"] },
      { p: "Ramen", h: ["Caldo caliente", "Japón", "Bowl", "Fideos largos"] },
    ],
  },
  {
    id: "lugares",
    nom: "🌍 Lugares",
    activo: true,
    builtin: true,
    palabras: [
      { p: "Playa", h: ["Arena", "Olas", "Bikini", "Verano"] },
      { p: "Montaña", h: ["Cumbre", "Nieve", "Escalar", "Frío extremo"] },
      { p: "Bosque", h: ["Árboles", "Animales salvajes", "Sombra", "Verde"] },
      {
        p: "Desierto",
        h: ["Calor extremo", "Cactus", "Arena infinita", "Seco"],
      },
      { p: "Aeropuerto", h: ["Vuelos", "Maletas", "Partidas", "Llegadas"] },
      { p: "Hospital", h: ["Médicos", "Urgencias", "Blanco", "Enfermeras"] },
    ],
  },
  {
    id: "objetos",
    nom: "🎮 Objetos",
    activo: true,
    builtin: true,
    palabras: [
      {
        p: "Telescopio",
        h: ["Estrellas", "Lentes", "Astronomía", "Lejano"],
      },
      { p: "Submarino", h: ["Profundo", "Agua", "Presión", "Naval"] },
      { p: "Piano", h: ["Teclas", "Concierto", "Notas", "Madera"] },
      { p: "Cohete", h: ["Espacio", "Lanzamiento", "Combustible", "NASA"] },
      { p: "Linterna", h: ["Haz de luz", "Baterías", "Oscuridad", "LED"] },
    ],
  },
  {
    id: "animales",
    nom: "🐾 Animales",
    activo: true,
    builtin: true,
    palabras: [
      { p: "León", h: ["Melena", "Rugido", "África", "Rey"] },
      { p: "Delfín", h: ["Océano", "Saltos", "Inteligente", "Ecos"] },
      {
        p: "Pingüino",
        h: ["Antártida", "No vuela", "Blanco y negro", "Pesca"],
      },
      { p: "Camello", h: ["Jorobas", "Desierto", "Agua interna", "Árido"] },
      {
        p: "Murciélago",
        h: ["Noche", "Cueva", "Ecolocalización", "Alas"],
      },
    ],
  },
  ...EXTRA_PACKAGES,
]);

export const DEFAULT_BUILTIN_IDS = Object.freeze(
  new Set(DEFAULT_PACKAGES.map((pack) => pack.id)),
);

export const INITIAL_CONFIG = Object.freeze({
  modo: "classic",
  numImpostores: 1,
  numBlancos: 1,
  tiempoDebate: 120,
  ordenAleatorio: false,
  mostrarPista: true,
  ciegoPalabraUnica: false,
  caosDetective: true,
  caosBlancos: true,
  caosImpostorCiego: false,
  randModosActivos: PLAYABLE_MODES,
  randTotalmenteAleatorio: false,
  randDetective: true,
  randBlancos: true,
  randImpostorCiego: false,
  debateOrdenAleatorio: false,
});

export const BOOLEAN_CONFIG_KEYS = Object.freeze([
  "ordenAleatorio",
  "mostrarPista",
  "ciegoPalabraUnica",
  "caosDetective",
  "caosBlancos",
  "caosImpostorCiego",
  "randTotalmenteAleatorio",
  "randDetective",
  "randBlancos",
  "randImpostorCiego",
  "debateOrdenAleatorio",
]);

export const CHAOS_ROLE_OPTIONS = Object.freeze([
  {
    key: "caosDetective",
    ico: "🕵️",
    label: "Detective",
    help: "1 civil conoce la pista del impostor",
  },
  {
    key: "caosBlancos",
    ico: "⬜",
    label: "Blancos",
    help: "Jugadores sin palabra asignada",
  },
  {
    key: "caosImpostorCiego",
    ico: "🙈",
    label: "Impostor Ciego",
    help: "Impostores reciben una palabra diferente",
  },
]);

export const RANDOM_ROLE_OPTIONS = Object.freeze([
  {
    key: "randDetective",
    ico: "🕵️",
    label: "Detective",
    help: "Solo 1, puede ser blanco",
  },
  {
    key: "randBlancos",
    ico: "⬜",
    label: "Blancos",
    help: "Jugadores sin palabra",
  },
  {
    key: "randImpostorCiego",
    ico: "🙈",
    label: "Impostor Ciego",
    help: "Impostores reciben otra palabra",
  },
]);

export const RANDOM_EXTRA_MODES = Object.freeze(["chaos", "blind"]);
