export const GITHUB_REPO = "eddydktslorp/Fake-Impostor";
export const RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
export const RELEASE_DOWNLOAD_PREFIX = `https://github.com/${GITHUB_REPO}/releases/download/`;

export class UpdateError extends Error {
  constructor(message, code = "update_error") {
    super(message);
    this.name = "UpdateError";
    this.code = code;
  }
}

export function parseVersion(raw) {
  if (typeof raw !== "string") return null;
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(
    raw.trim(),
  );
  if (!match) return null;
  return {
    parts: [Number(match[1]), Number(match[2]), Number(match[3])],
    prerelease: match[4] || null,
  };
}

export function compareVersions(left, right) {
  const a = parseVersion(left);
  const b = parseVersion(right);
  if (!a || !b) {
    throw new UpdateError(
      `Versión no reconocida: ${left} o ${right}.`,
      "invalid_version",
    );
  }
  for (let index = 0; index < 3; index += 1) {
    if (a.parts[index] !== b.parts[index]) {
      return a.parts[index] > b.parts[index] ? 1 : -1;
    }
  }
  if (a.prerelease === b.prerelease) return 0;
  if (!a.prerelease) return 1;
  if (!b.prerelease) return -1;
  return a.prerelease > b.prerelease ? 1 : -1;
}

export function isNewerVersion(candidate, current) {
  return compareVersions(candidate, current) > 0;
}

export function isAllowedDownloadUrl(url) {
  return (
    typeof url === "string" &&
    url.startsWith(RELEASE_DOWNLOAD_PREFIX) &&
    !url.includes("..") &&
    /\.apk$/i.test(url)
  );
}

export function pickApkAsset(release, latestVersion) {
  if (!release || !Array.isArray(release.assets)) return null;
  const apkAssets = release.assets.filter(
    (asset) =>
      asset &&
      typeof asset.name === "string" &&
      /\.apk$/i.test(asset.name) &&
      isAllowedDownloadUrl(asset.browser_download_url),
  );
  const preferredName = `Fake-Impostor-v${latestVersion}.apk`.toLowerCase();
  return (
    apkAssets.find(
      (asset) => asset.name.toLowerCase() === preferredName,
    ) ??
    apkAssets.find((asset) =>
      asset.name.toLowerCase().includes(`v${latestVersion}`),
    ) ??
    null
  );
}

export function evaluateRelease(release, currentVersion) {
  if (!release || typeof release !== "object") {
    throw new UpdateError(
      "GitHub devolvió una respuesta inesperada.",
      "invalid_response",
    );
  }
  if (release.draft || release.prerelease) {
    throw new UpdateError(
      "La última versión publicada aún no es estable.",
      "unstable_release",
    );
  }
  const latestVersion = parseVersion(release.tag_name);
  if (!latestVersion) {
    throw new UpdateError(
      "La etiqueta de la última versión no es válida.",
      "invalid_tag",
    );
  }
  const normalizedLatest = `${latestVersion.parts.join(".")}${
    latestVersion.prerelease ? `-${latestVersion.prerelease}` : ""
  }`;

  if (!isNewerVersion(normalizedLatest, currentVersion)) {
    return {
      status: "up-to-date",
      currentVersion,
      latestVersion: normalizedLatest,
      releaseUrl:
        typeof release.html_url === "string" ? release.html_url : null,
    };
  }

  const apk = pickApkAsset(release, normalizedLatest);
  if (!apk) {
    throw new UpdateError(
      "La nueva versión existe, pero la release no publica un APK descargable.",
      "missing_apk",
    );
  }

  return {
    status: "available",
    currentVersion,
    latestVersion: normalizedLatest,
    releaseUrl: release.html_url,
    publishedAt: release.published_at ?? null,
    notes: typeof release.body === "string" ? release.body.trim() : "",
    apk: {
      name: apk.name,
      url: apk.browser_download_url,
      size: Number(apk.size) || 0,
      updatedAt: apk.updated_at ?? null,
    },
  };
}

export async function checkForNewRelease({
  currentVersion,
  fetchImpl = globalThis.fetch,
  apiUrl = RELEASES_API_URL,
  signal,
} = {}) {
  if (!parseVersion(currentVersion)) {
    throw new UpdateError(
      "La versión instalada no es válida.",
      "invalid_version",
    );
  }
  if (typeof fetchImpl !== "function") {
    throw new UpdateError(
      "Este entorno no permite consultar actualizaciones.",
      "unsupported",
    );
  }
  let response;
  try {
    response = await fetchImpl(apiUrl, {
      method: "GET",
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new UpdateError(
      "No se pudo conectar con GitHub. Revisa tu conexión e inténtalo de nuevo.",
      "network",
    );
  }
  if (response.status === 404) {
    throw new UpdateError(
      "Todavía no hay una release pública disponible.",
      "not_found",
    );
  }
  if (response.status === 403 || response.status === 429) {
    throw new UpdateError(
      "GitHub limitó las consultas por ahora. Inténtalo más tarde.",
      "rate_limit",
    );
  }
  if (!response.ok) {
    throw new UpdateError(
      `GitHub respondió con error ${response.status}.`,
      "http_error",
    );
  }
  let release;
  try {
    release = await response.json();
  } catch {
    throw new UpdateError(
      "No se pudo leer la respuesta de GitHub.",
      "invalid_response",
    );
  }
  return evaluateRelease(release, currentVersion);
}

export function formatBytes(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return "tamaño desconocido";
  if (value < 1024 * 1024) {
    return `${Math.max(1, Math.round(value / 1024))} KB`;
  }
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}
