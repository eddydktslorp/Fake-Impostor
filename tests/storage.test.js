import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { STORAGE_KEYS } from "../src/game/constants.js";
import {
  BACKUP_APP,
  BACKUP_KIND,
  SCHEMA_VERSION,
  backupFileName,
  createBackup,
  loadGameState,
  normalizeState,
  parseBackup,
  serializeBackup,
  writeGameState,
} from "../src/game/storage.js";

class MemoryStorage {
  constructor() {
    this.map = new Map();
  }
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    this.map.set(key, String(value));
  }
  removeItem(key) {
    this.map.delete(key);
  }
  clear() {
    this.map.clear();
  }
}

let storage;

beforeEach(() => {
  storage = new MemoryStorage();
  globalThis.window = { localStorage: storage };
});

function customPlayer(state, name) {
  return {
    ...state,
    players: state.players.map((player, index) =>
      index === 0 ? { ...player, nombre: name, isDefault: false } : player,
    ),
  };
}

test("guarda el estado v3 en una sola clave y lo recupera normalizado", () => {
  const base = normalizeState({});
  const state = customPlayer(base, "Ana");
  assert.equal(writeGameState(state), true);

  const raw = storage.getItem(STORAGE_KEYS.state);
  assert.ok(raw);
  const envelope = JSON.parse(raw);
  assert.equal(envelope.app, BACKUP_APP);
  assert.equal(envelope.schemaVersion, SCHEMA_VERSION);
  assert.equal(storage.getItem(STORAGE_KEYS.config), null);
  assert.equal(storage.getItem(STORAGE_KEYS.players), null);

  const loaded = loadGameState();
  assert.equal(loaded.players[0].nombre, "Ana");
  assert.equal(loaded.players.length, state.players.length);
  assert.equal(loaded.packages.length, state.packages.length);
});

test("migra las claves legadas v2 sin perder personalizaciones", () => {
  const base = normalizeState({});
  const legacyConfig = { ...base.config, tiempoDebate: 90 };
  const legacyPlayers = customPlayer(base, "Lucía").players;
  const legacyPackages = base.packages.map((pack, index) =>
    index === 0 ? { ...pack, nom: "Paquete propio" } : pack,
  );
  storage.setItem(STORAGE_KEYS.config, JSON.stringify(legacyConfig));
  storage.setItem(STORAGE_KEYS.players, JSON.stringify(legacyPlayers));
  storage.setItem(STORAGE_KEYS.packages, JSON.stringify(legacyPackages));

  const loaded = loadGameState();
  assert.equal(loaded.config.tiempoDebate, 90);
  assert.equal(loaded.players[0].nombre, "Lucía");
  assert.equal(loaded.packages[0].nom, "Paquete propio");
  assert.ok(storage.getItem(STORAGE_KEYS.state));
  assert.equal(JSON.parse(storage.getItem(STORAGE_KEYS.state)).schemaVersion, 3);
});

test("recupera el respaldo anterior si el estado primario está corrupto", () => {
  const older = customPlayer(normalizeState({}), "Respaldo sano");
  const newer = customPlayer(normalizeState({}), "Último guardado");
  assert.equal(writeGameState(older), true);
  assert.equal(writeGameState(newer), true);
  assert.ok(storage.getItem(STORAGE_KEYS.backup));

  storage.setItem(STORAGE_KEYS.state, "{esto no es json");
  const loaded = loadGameState();
  assert.equal(loaded.players[0].nombre, "Respaldo sano");
  const repaired = JSON.parse(storage.getItem(STORAGE_KEYS.state));
  assert.equal(repaired.schemaVersion, 3);
  assert.equal(repaired.state.players[0].nombre, "Respaldo sano");
});

test("serializa un respaldo con identificadores y versión de esquema", () => {
  const state = customPlayer(normalizeState({}), "Mateo");
  const raw = serializeBackup(state, new Date("2027-01-01T15:30:00.000Z"));
  assert.equal(typeof raw, "string");
  const parsed = JSON.parse(raw);
  assert.equal(parsed.app, "fake-impostor");
  assert.equal(parsed.kind, "respaldo");
  assert.equal(parsed.schemaVersion, 3);
  assert.equal(parsed.exportedAt, "2027-01-01T15:30:00.000Z");
  assert.equal(parsed.data.players[0].nombre, "Mateo");
  assert.deepEqual(createBackup(state).data, normalizeState(state));
});

test("importa un respaldo válido y rechaza archivos ajenos o dañados", () => {
  const state = customPlayer(normalizeState({}), "Sofía");
  const raw = serializeBackup(state, new Date("2027-01-01T15:30:00.000Z"));
  const result = parseBackup(raw);
  assert.equal(result.ok, true);
  assert.equal(result.exportedAt, "2027-01-01T15:30:00.000Z");
  assert.equal(result.state.players[0].nombre, "Sofía");
  assert.equal(result.state.packages.length, state.packages.length);

  assert.equal(parseBackup("no es json").ok, false);
  assert.equal(parseBackup("[]").ok, false);
  assert.equal(
    parseBackup({ ...JSON.parse(raw), app: "otra-app" }).ok,
    false,
  );
  assert.equal(
    parseBackup({ ...JSON.parse(raw), kind: "estado" }).ok,
    false,
  );
  assert.equal(
    parseBackup({ ...JSON.parse(raw), schemaVersion: 999 }).ok,
    false,
  );
  assert.equal(parseBackup({ ...JSON.parse(raw), data: null }).ok, false);
});

test("el nombre de respaldo usa la fecha local y extensión JSON", () => {
  const name = backupFileName(new Date(2027, 0, 1, 23, 59, 59));
  assert.equal(name, "fake-impostor-respaldo-2027-01-01.json");
});
