import { useCallback, useEffect, useRef, useState } from "react";
import { APP_VERSION } from "../game/constants.js";
import {
  checkForNewRelease,
  isAllowedDownloadUrl,
} from "../game/updater.js";
import {
  downloadUpdateNative,
  getNativeDownloadStatus,
  installDownloadedUpdate,
  isNativeAndroid,
  openExternalRelease,
} from "../native/nativeBridge.js";

const POLL_INTERVAL_MS = 700;

export function useUpdater({ autoCheck = true } = {}) {
  const [status, setStatus] = useState("idle");
  const [release, setRelease] = useState(null);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(0);
  const [checkedAt, setCheckedAt] = useState(null);
  const [download, setDownload] = useState(null);

  const mountedRef = useRef(true);
  const checkingRef = useRef(false);
  const downloadRef = useRef(null);
  const timerRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = null;
      abortRef.current?.abort();
    };
  }, []);

  const pollDownload = useCallback(async () => {
    const current = downloadRef.current;
    if (!current) return;
    try {
      const info = await getNativeDownloadStatus(current.id);
      if (!mountedRef.current || downloadRef.current?.id !== current.id) return;
      if (info.total > 0) {
        setProgress(Math.min(1, Math.max(0, info.downloaded / info.total)));
      }
      if (info.status === "successful") {
        setProgress(1);
        setStatus("downloaded");
        timerRef.current = null;
        return;
      }
      if (info.status === "failed" || info.status === "unknown") {
        setError(
          "La descarga de la actualización se interrumpió. Inténtalo de nuevo.",
        );
        downloadRef.current = null;
        setDownload(null);
        setStatus("error");
        timerRef.current = null;
        return;
      }
      setStatus("downloading");
      timerRef.current = window.setTimeout(pollDownload, POLL_INTERVAL_MS);
    } catch (pollError) {
      if (!mountedRef.current) return;
      setError(
        pollError?.message || "No se pudo consultar el estado de la descarga.",
      );
      downloadRef.current = null;
      setDownload(null);
      setStatus("error");
      timerRef.current = null;
    }
  }, []);

  const runCheck = useCallback(async ({ silent = false } = {}) => {
    if (checkingRef.current || downloadRef.current) return;
    const native = isNativeAndroid();
    if (!native && !navigator.onLine) {
      if (!silent) {
        setError("No hay conexión a internet. Prueba de nuevo cuando vuelva.");
        setStatus("error");
      }
      return;
    }
    checkingRef.current = true;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    if (!silent) {
      setError(null);
      setStatus("checking");
    }
    try {
      const result = await checkForNewRelease({
        currentVersion: APP_VERSION,
        signal: controller.signal,
      });
      if (!mountedRef.current || abortRef.current !== controller) return;
      setCheckedAt(new Date().toISOString());
      if (result.status === "available") {
        setRelease(result);
        setStatus("available");
        setError(null);
      } else {
        setRelease(null);
        setStatus("up-to-date");
        setError(null);
      }
    } catch (checkError) {
      if (!mountedRef.current || abortRef.current !== controller) return;
      if (silent && checkError?.code === "network") return;
      setError(
        checkError?.message ||
          "No se pudo consultar si hay una versión nueva.",
      );
      setStatus("error");
    } finally {
      window.clearTimeout(timeout);
      checkingRef.current = false;
    }
  }, []);

  const startUpdate = useCallback(async () => {
    if (!release) return;
    if (!isAllowedDownloadUrl(release.apk.url)) {
      setError("El enlace de descarga no pertenece a este proyecto.");
      setStatus("error");
      return;
    }
    if (!isNativeAndroid()) {
      openExternalRelease(release.releaseUrl);
      return;
    }
    if (downloadRef.current) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setError(null);
    setProgress(0);
    setStatus("downloading");
    try {
      const started = await downloadUpdateNative({
        url: release.apk.url,
        fileName: release.apk.name,
      });
      if (!mountedRef.current) return;
      downloadRef.current = {
        id: started.downloadId,
        fileName: started.fileName,
      };
      setDownload({ ...downloadRef.current });
      pollDownload();
    } catch (downloadError) {
      if (!mountedRef.current) return;
      setError(
        downloadError?.message || "No se pudo iniciar la descarga del APK.",
      );
      setStatus("error");
    }
  }, [pollDownload, release]);

  const installUpdate = useCallback(async () => {
    const current = downloadRef.current;
    if (!current || !release) return;
    if (!isNativeAndroid()) {
      openExternalRelease(release.releaseUrl);
      return;
    }
    setError(null);
    setStatus("installing");
    try {
      const result = await installDownloadedUpdate(current);
      if (!mountedRef.current) return;
      setStatus(
        result.status === "permission_required" ? "permission_required" : "downloaded",
      );
    } catch (installError) {
      if (!mountedRef.current) return;
      setError(
        installError?.message ||
          "No se pudo abrir el instalador de Android.",
      );
      setStatus("downloaded");
    }
  }, [release]);

  const openRelease = useCallback(() => {
    if (release?.releaseUrl) openExternalRelease(release.releaseUrl);
  }, [release]);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    if (autoCheck) runCheck({ silent: true });
  }, [autoCheck, runCheck]);

  return {
    status,
    release,
    error,
    progress,
    checkedAt,
    download,
    isNative: isNativeAndroid(),
    checkForUpdates: () => runCheck({ silent: false }),
    startUpdate,
    installUpdate,
    openRelease,
    clearError,
  };
}
