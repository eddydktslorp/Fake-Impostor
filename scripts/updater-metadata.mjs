import { createHash } from "node:crypto";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = resolve(import.meta.dirname, "..");
const REPO = "eddydktslorp/Fake-Impostor";

export function buildUpdaterMetadata({
  version,
  apkName,
  apkSize,
  sha256,
  publishedAt = new Date().toISOString(),
  releaseNotes = "",
}) {
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
    throw new Error(`Versión inválida para metadatos: ${version}`);
  }
  if (!/^[0-9a-f]{64}$/.test(sha256)) {
    throw new Error("El hash SHA-256 debe tener 64 caracteres hexadecimales.");
  }
  if (!/\.apk$/i.test(apkName) || !apkName.includes(`v${version}`)) {
    throw new Error("El nombre del APK debe incluir la versión.");
  }
  if (!Number.isInteger(apkSize) || apkSize <= 0) {
    throw new Error("El tamaño del APK no es válido.");
  }
  const baseUrl = `https://github.com/${REPO}/releases/download/v${version}`;
  return {
    app: "fake-impostor",
    schemaVersion: 1,
    version,
    publishedAt,
    platform: "android",
    minSdk: 24,
    download: {
      name: apkName,
      url: `${baseUrl}/${apkName}`,
      mimeType: "application/vnd.android.package-archive",
      size: apkSize,
      sha256,
    },
    checksum: {
      algorithm: "sha256",
      name: `${apkName}.sha256`,
      url: `${baseUrl}/${apkName}.sha256`,
      value: sha256,
    },
    releaseUrl: `https://github.com/${REPO}/releases/tag/v${version}`,
    releaseNotes: releaseNotes.trim(),
    updatePolicy: {
      android:
        "La app consulta la última release, descarga el APK solo tras confirmación y abre el instalador del sistema; el usuario decide instalar.",
      web: "Solo consulta y enlaza la release. La actualización del APK se instala manualmente.",
    },
  };
}

function readVersion(root) {
  const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
  const constants = readFileSync(
    resolve(root, "src/game/constants.js"),
    "utf8",
  );
  const match = /APP_VERSION\s*=\s*"([^"]+)"/.exec(constants);
  const appVersion = match?.[1];
  if (!appVersion || appVersion !== pkg.version) {
    throw new Error(
      `La versión de package.json (${pkg.version}) no coincide con APP_VERSION (${appVersion}).`,
    );
  }
  return appVersion;
}

function main() {
  const args = process.argv.slice(2);
  const option = (name, fallback) => {
    const index = args.indexOf(name);
    return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
  };
  const version = readVersion(ROOT);
  const apkPath = resolve(
    ROOT,
    option("--apk", `builds/apk/Fake-Impostor-v${version}.apk`),
  );
  const outputPath = resolve(
    ROOT,
    option("--out", "builds/apk/updater.json"),
  );
  const notes = option(
    "--notes",
    "Actualizador integrado, Ajustes con apoyo y respaldo, migración de datos y mejoras de accesibilidad.",
  );
  const apkBytes = readFileSync(apkPath);
  const sha256 = createHash("sha256").update(apkBytes).digest("hex");
  const metadata = buildUpdaterMetadata({
    version,
    apkName: basename(apkPath),
    apkSize: statSync(apkPath).size,
    sha256,
    releaseNotes: notes,
  });
  writeFileSync(outputPath, `${JSON.stringify(metadata, null, 2)}\n`, "utf8");
  writeFileSync(
    `${apkPath}.sha256`,
    `${sha256}  ${basename(apkPath)}\n`,
    "utf8",
  );
  process.stdout.write(
    `updater.json generado para v${version}: ${metadata.download.name} (${metadata.download.size} bytes)\nSHA-256 ${sha256}\n`,
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  main();
}
