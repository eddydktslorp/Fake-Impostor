import { Capacitor, registerPlugin } from "@capacitor/core";

const UpdateManager = registerPlugin("UpdateManager");

export function isNativeAndroid() {
  return (
    Capacitor.isNativePlatform() &&
    Capacitor.getPlatform() === "android"
  );
}

function requireAndroid() {
  if (!isNativeAndroid()) {
    throw new Error("Esta función nativa solo está disponible en Android.");
  }
}

export async function downloadUpdateNative({ url, fileName }) {
  requireAndroid();
  return UpdateManager.downloadUpdate({ url, fileName });
}

export async function getNativeDownloadStatus(downloadId) {
  requireAndroid();
  return UpdateManager.getDownloadStatus({ downloadId });
}

export async function installDownloadedUpdate({ downloadId, fileName }) {
  requireAndroid();
  return UpdateManager.installUpdate({ downloadId, fileName });
}

export async function setAutoStart(enabled) {
  requireAndroid();
  return UpdateManager.setAutoStart({ enabled: Boolean(enabled) });
}

export async function getAutoStart() {
  if (!isNativeAndroid()) return { enabled: false };
  return UpdateManager.getAutoStart();
}

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () =>
      reject(new Error("No se pudo leer el archivo para guardarlo."));
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const separator = result.indexOf(",");
      if (separator < 0) {
        reject(new Error("El archivo no se pudo codificar."));
        return;
      }
      resolve(result.slice(separator + 1));
    };
    reader.readAsDataURL(blob);
  });
}

function safeWebFileName(fileName) {
  return String(fileName || "archivo")
    .trim()
    .replace(/[^A-Za-z0-9._-]/g, "_");
}

export async function saveFileToDownloads({
  blob,
  fileName,
  mimeType = "application/octet-stream",
}) {
  if (isNativeAndroid()) {
    const base64 = await blobToBase64(blob);
    return UpdateManager.saveFile({
      fileName: safeWebFileName(fileName),
      base64,
      mimeType,
    });
  }
  if (typeof document === "undefined" || typeof URL === "undefined") {
    throw new Error("Este entorno no permite guardar archivos.");
  }
  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = safeWebFileName(fileName);
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }
  return {
    location: "Descargas del navegador",
    displayName: safeWebFileName(fileName),
  };
}

export function openExternalRelease(url) {
  if (typeof window === "undefined") return;
  window.open(url, "_blank", "noopener,noreferrer");
}
