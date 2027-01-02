import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { APP_VERSION } from "../src/game/constants.js";
import {
  RELEASE_DOWNLOAD_PREFIX,
  RELEASES_API_URL,
  UpdateError,
  checkForNewRelease,
  compareVersions,
  evaluateRelease,
  formatBytes,
  isAllowedDownloadUrl,
  isNewerVersion,
  parseVersion,
  pickApkAsset,
} from "../src/game/updater.js";
import { buildUpdaterMetadata } from "../scripts/updater-metadata.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const GOOD_APK = `${RELEASE_DOWNLOAD_PREFIX}v1.2.0/Fake-Impostor-v1.2.0.apk`;

function makeRelease(overrides = {}) {
  return {
    tag_name: "v1.2.0",
    html_url: "https://github.com/eddydktslorp/Fake-Impostor/releases/tag/v1.2.0",
    published_at: "2027-02-01T12:00:00Z",
    body: "  Mejoras de la actualización  ",
    draft: false,
    prerelease: false,
    assets: [
      {
        name: "Fake-Impostor-v1.2.0.apk",
        browser_download_url: GOOD_APK,
        size: 12345678,
        updated_at: "2027-02-01T12:01:00Z",
      },
    ],
    ...overrides,
  };
}

test("parseVersion acepta versiones con o sin prefijo v", () => {
  assert.deepEqual(parseVersion("v1.2.3"), {
    parts: [1, 2, 3],
    prerelease: null,
  });
  assert.deepEqual(parseVersion(" 2.0.0-beta.1 "), {
    parts: [2, 0, 0],
    prerelease: "beta.1",
  });
  assert.equal(parseVersion("1.2"), null);
  assert.equal(parseVersion("v1.2.3.4"), null);
  assert.equal(parseVersion(null), null);
  assert.equal(parseVersion("abc"), null);
});

test("compareVersions ordena por número y trata prerelease como anterior", () => {
  assert.equal(compareVersions("v1.1.0", "1.0.9"), 1);
  assert.equal(compareVersions("1.0.0", "1.0.0"), 0);
  assert.equal(compareVersions("1.0.0", "1.0.1"), -1);
  assert.equal(compareVersions("1.2.0", "1.2.0-rc.1"), 1);
  assert.equal(compareVersions("1.2.0-rc.1", "1.2.0"), -1);
  assert.equal(isNewerVersion("1.1.0", "1.0.0"), true);
  assert.equal(isNewerVersion("1.0.0", "1.0.0"), false);
  assert.throws(() => compareVersions("nope", "1.0.0"), UpdateError);
});

test("solo permite descargas APK del repositorio y release oficiales", () => {
  assert.equal(isAllowedDownloadUrl(GOOD_APK), true);
  assert.equal(isAllowedDownloadUrl(GOOD_APK.replace(".apk", ".APK")), true);
  assert.equal(
    isAllowedDownloadUrl("https://github.com/otro-usuario/Fake-Impostor/releases/download/v1.2.0/Fake-Impostor-v1.2.0.apk"),
    false,
  );
  assert.equal(
    isAllowedDownloadUrl("https://github.com/eddydktslorp/Fake-Impostor/releases/download/v1.2.0/../../evil.apk"),
    false,
  );
  assert.equal(isAllowedDownloadUrl(GOOD_APK.replace("https://", "http://")), false);
  assert.equal(isAllowedDownloadUrl(GOOD_APK.replace(".apk", ".exe")), false);
  assert.equal(isAllowedDownloadUrl("https://evil.example/Fake-Impostor-v1.2.0.apk"), false);
  assert.equal(isAllowedDownloadUrl(null), false);
});

test("pickApkAsset prefiere el APK versionado e ignora enlaces no permitidos", () => {
  const release = makeRelease({
    assets: [
      {
        name: "Fake-Impostor-v1.2.0.apk",
        browser_download_url: "https://evil.example/Fake-Impostor-v1.2.0.apk",
        size: 10,
      },
      {
        name: "Fake-Impostor-v1.2.0.apk.sha256",
        browser_download_url: `${RELEASE_DOWNLOAD_PREFIX}v1.2.0/Fake-Impostor-v1.2.0.apk.sha256`,
        size: 64,
      },
      {
        name: "Fake-Impostor-v1.2.0.apk",
        browser_download_url: GOOD_APK,
        size: 12345678,
      },
    ],
  });
  assert.equal(pickApkAsset(release, "1.2.0").browser_download_url, GOOD_APK);
  assert.equal(
    pickApkAsset(
      makeRelease({ assets: [{ name: "codigo.zip", browser_download_url: `${RELEASE_DOWNLOAD_PREFIX}v1.2.0/codigo.zip` }] }),
      "1.2.0",
    ),
    null,
  );
});

test("evaluateRelease devuelve available con el APK oficial cuando hay versión nueva", () => {
  const result = evaluateRelease(makeRelease(), "1.1.0");
  assert.equal(result.status, "available");
  assert.equal(result.currentVersion, "1.1.0");
  assert.equal(result.latestVersion, "1.2.0");
  assert.equal(result.notes, "Mejoras de la actualización");
  assert.deepEqual(result.apk, {
    name: "Fake-Impostor-v1.2.0.apk",
    url: GOOD_APK,
    size: 12345678,
    updatedAt: "2027-02-01T12:01:00Z",
  });
});

test("evaluateRelease informa up-to-date sin exigir APK y rechaza borradores", () => {
  const result = evaluateRelease(
    makeRelease({ tag_name: "v1.1.0", assets: [] }),
    "1.1.0",
  );
  assert.equal(result.status, "up-to-date");
  assert.equal(result.latestVersion, "1.1.0");
  assert.equal("apk" in result, false);

  assert.throws(
    () => evaluateRelease(makeRelease({ draft: true }), "1.1.0"),
    (error) => error.code === "unstable_release",
  );
  assert.throws(
    () => evaluateRelease(makeRelease({ assets: [] }), "1.1.0"),
    (error) => error.code === "missing_apk",
  );
});

test("checkForNewRelease consulta la API oficial con cabeceras de GitHub", async () => {
  let captured = null;
  const fetchImpl = async (url, options) => {
    captured = { url, options };
    return { ok: true, status: 200, json: async () => makeRelease() };
  };
  const result = await checkForNewRelease({
    currentVersion: "1.1.0",
    fetchImpl,
  });
  assert.equal(result.status, "available");
  assert.equal(captured.url, RELEASES_API_URL);
  assert.equal(captured.options.method, "GET");
  assert.equal(captured.options.headers.Accept, "application/vnd.github+json");
});

test("checkForNewRelease traduce errores de red, límite y respuestas inválidas", async () => {
  const run = (fetchImpl) =>
    checkForNewRelease({ currentVersion: "1.1.0", fetchImpl });

  await assert.rejects(
    run(async () => {
      throw new TypeError("offline");
    }),
    (error) => error.code === "network",
  );
  await assert.rejects(
    run(async () => ({ ok: false, status: 404 })),
    (error) => error.code === "not_found",
  );
  await assert.rejects(
    run(async () => ({ ok: false, status: 429 })),
    (error) => error.code === "rate_limit",
  );
  await assert.rejects(
    run(async () => ({ ok: false, status: 500 })),
    (error) => error.code === "http_error",
  );
  await assert.rejects(
    run(async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError("bad"); } })),
    (error) => error.code === "invalid_response",
  );
  await assert.rejects(
    checkForNewRelease({ currentVersion: "1.1.0", fetchImpl: null }),
    (error) => error.code === "unsupported",
  );
  const abort = new Error("abortado");
  abort.name = "AbortError";
  await assert.rejects(
    run(async () => {
      throw abort;
    }),
    (error) => error.name === "AbortError",
  );
});

test("formatBytes produce etiquetas legibles y un texto para valores inválidos", () => {
  assert.equal(formatBytes(0), "tamaño desconocido");
  assert.equal(formatBytes("abc"), "tamaño desconocido");
  assert.equal(formatBytes(512), "1 KB");
  assert.equal(formatBytes(2 * 1024 * 1024), "2.0 MB");
});

test("la versión de la app, package.json y los metadatos del actualizador coinciden", () => {
  const pkg = JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8"));
  assert.equal(APP_VERSION, pkg.version);
  assert.equal(pkg.version, "1.1.0");

  const sha256 = "a".repeat(64);
  const metadata = buildUpdaterMetadata({
    version: "1.1.0",
    apkName: "Fake-Impostor-v1.1.0.apk",
    apkSize: 1234,
    sha256,
    publishedAt: "2027-01-02T00:00:00.000Z",
    releaseNotes: "Notas de prueba",
  });
  assert.equal(metadata.version, "1.1.0");
  assert.equal(metadata.download.url, `${RELEASE_DOWNLOAD_PREFIX}v1.1.0/Fake-Impostor-v1.1.0.apk`);
  assert.equal(metadata.checksum.url, `${RELEASE_DOWNLOAD_PREFIX}v1.1.0/Fake-Impostor-v1.1.0.apk.sha256`);
  assert.equal(metadata.checksum.value, sha256);
  assert.equal(metadata.releaseNotes, "Notas de prueba");
  assert.equal(isAllowedDownloadUrl(metadata.download.url), true);
  assert.equal(metadata.schemaVersion, 1);

  assert.throws(() =>
    buildUpdaterMetadata({
      version: "1.1.0",
      apkName: "Fake-Impostor-v1.0.0.apk",
      apkSize: 1234,
      sha256,
    }),
  );
  assert.throws(() =>
    buildUpdaterMetadata({
      version: "1.1.0",
      apkName: "Fake-Impostor-v1.1.0.apk",
      apkSize: 1234,
      sha256: "no-es-un-hash",
    }),
  );
});
