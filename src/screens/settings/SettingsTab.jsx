import { memo, useEffect, useRef, useState } from "react";
import apoyoQr from "../../assets/apoyo-qr.png";
import { APP_VERSION } from "../../game/constants.js";
import { parseBackup } from "../../game/storage.js";
import { formatBytes } from "../../game/updater.js";
import {
  getAutoStart,
  isNativeAndroid,
  saveFileToDownloads,
  setAutoStart,
} from "../../native/nativeBridge.js";
import { useStudio } from "../../studio/studioTheme.js";

const REPO_URL = "https://github.com/eddydktslorp/Fake-Impostor";
const AUTHOR_URL = "https://github.com/eddydktslorp";
const KOFI_URL = "https://ko-fi.com/eddydktslorp";
const QR_FILE_NAME = "Fake-Impostor-QR-apoyo.png";

function formatCheckedAt(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatExportDate(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("es-PE", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export const SettingsTab = memo(function SettingsTab({
  onBack,
  onExportBackup,
  onRestoreBackup,
  playerCount,
  packageCount,
  updater,
}) {
  const studio = useStudio();
  const native = isNativeAndroid();
  const [qrOpen, setQrOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [backupStatus, setBackupStatus] = useState(null);
  const [pendingRestore, setPendingRestore] = useState(null);
  const [autoStart, setAutoStartState] = useState(false);
  const [autoStartBusy, setAutoStartBusy] = useState(false);
  const [autoStartError, setAutoStartError] = useState(null);
  const [qrDownloading, setQrDownloading] = useState(false);
  const [qrStatus, setQrStatus] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    if (!native) return undefined;
    getAutoStart()
      .then((result) => {
        if (active) setAutoStartState(Boolean(result?.enabled));
      })
      .catch(() => {
        if (active) setAutoStartError("No se pudo leer esta preferencia.");
      });
    return () => {
      active = false;
    };
  }, [native]);

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    setBackupStatus(null);
    try {
      const result = await onExportBackup();
      setBackupStatus({
        tone: "ok",
        text: `Respaldo guardado${result?.displayName ? `: ${result.displayName}` : ""}${
          result?.location ? ` (${result.location})` : ""
        }.`,
      });
    } catch (error) {
      setBackupStatus({
        tone: "bad",
        text: error?.message || "No se pudo guardar el respaldo.",
      });
    } finally {
      setExporting(false);
    }
  };

  const handleFileSelected = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBackupStatus(null);
    setPendingRestore(null);
    if (file.size > 2 * 1024 * 1024) {
      setBackupStatus({
        tone: "bad",
        text: "El archivo es demasiado grande para ser un respaldo de Fake Impostor.",
      });
      return;
    }
    try {
      const parsed = parseBackup(await file.text());
      if (!parsed.ok) {
        setBackupStatus({ tone: "bad", text: parsed.error });
        return;
      }
      setPendingRestore({
        state: parsed.state,
        exportedAt: parsed.exportedAt,
        fileName: file.name,
      });
    } catch {
      setBackupStatus({
        tone: "bad",
        text: "No se pudo leer el archivo. Debe ser un respaldo JSON de Fake Impostor.",
      });
    }
  };

  const confirmRestore = () => {
    if (!pendingRestore) return;
    try {
      onRestoreBackup(pendingRestore.state);
      setPendingRestore(null);
      setBackupStatus({
        tone: "ok",
        text: "Respaldo restaurado. Tu configuración, jugadores y paquetes ya están activos.",
      });
    } catch {
      setBackupStatus({
        tone: "bad",
        text: "No se pudo aplicar el respaldo. Tus datos actuales siguen intactos.",
      });
    }
  };

  const toggleAutoStart = async () => {
    if (!native || autoStartBusy) return;
    const next = !autoStart;
    setAutoStartBusy(true);
    setAutoStartError(null);
    try {
      const result = await setAutoStart(next);
      setAutoStartState(Boolean(result?.enabled));
    } catch {
      setAutoStartError("No se pudo cambiar el inicio automático.");
    } finally {
      setAutoStartBusy(false);
    }
  };

  const handleDownloadQr = async () => {
    if (qrDownloading) return;
    setQrDownloading(true);
    setQrStatus(null);
    try {
      const response = await fetch(apoyoQr);
      if (!response.ok) throw new Error("qr_unavailable");
      const blob = await response.blob();
      const result = await saveFileToDownloads({
        blob,
        fileName: QR_FILE_NAME,
        mimeType: "image/png",
      });
      setQrStatus({
        tone: "ok",
        text: `QR guardado${result?.location ? ` en ${result.location}` : ""}.`,
      });
    } catch {
      setQrStatus({
        tone: "bad",
        text: "No se pudo guardar el QR. Mantené pulsada la imagen para guardarla desde tu navegador.",
      });
    } finally {
      setQrDownloading(false);
    }
  };

  const {
    status,
    release,
    error,
    progress,
    checkedAt,
    download,
    checkForUpdates,
    startUpdate,
    installUpdate,
    openRelease,
  } = updater;

  const downloadBusy = [
    "downloading",
    "downloaded",
    "permission_required",
    "installing",
  ].includes(status);
  const checkBusy = status === "checking" || downloadBusy;
  const canRetryInstall =
    Boolean(download) && status === "error" && Boolean(release);
  const canRetryDownload =
    native && Boolean(release) && status === "error" && !download;

  let updateMessage = `Versión instalada: v${APP_VERSION}. Comprueba si hay una versión nueva.`;
  if (status === "checking") updateMessage = "Consultando la última release…";
  else if (status === "up-to-date") {
    updateMessage = `Estás al día: v${APP_VERSION} es la última versión disponible.`;
  } else if (status === "available" && release) {
    updateMessage = `Nueva versión disponible: v${release.latestVersion}.`;
  } else if (status === "downloading") {
    updateMessage = `Descargando la actualización… ${Math.round(progress * 100)}%.`;
  } else if (status === "downloaded") {
    updateMessage =
      "Descarga lista. Abrí el instalador de Android y confirmá la instalación.";
  } else if (status === "permission_required") {
    updateMessage =
      'Permití "Instalar apps desconocidas" para Fake Impostor en los ajustes del sistema y volvé a pulsar Instalar.';
  } else if (status === "installing") {
    updateMessage = "Abriendo el instalador de Android…";
  } else if (status === "error" && error) {
    updateMessage = error;
  }

  return (
    <div
      className="screen setup-screen pref-screen"
      style={{ paddingBottom: 170 }}
    >
      <div className="content" style={{ position: "relative", zIndex: 1 }}>
        <div className="pref-header">
          <button
            type="button"
            className="btn-sq"
            aria-label="Volver al inicio"
            onClick={onBack}
            style={{ fontSize: 17 }}
          >
            ←
          </button>
          <div>
            <p className="studio-kicker">Estudio {studio.name}</p>
            <h2
              style={{
                fontFamily: "var(--serif)",
                fontSize: 30,
                fontStyle: "italic",
              }}
            >
              Ajustes y apoyo
            </h2>
          </div>
        </div>

        <div className="pref-stack">
          <section className="pref-card" aria-labelledby="pref-theme-title">
            <div className="pref-head">
              <span className="pref-ico" aria-hidden="true">
                🎨
              </span>
              <div>
                <h3 id="pref-theme-title">Apariencia</h3>
                <p className="pref-sub">
                  Tema y estilo disponibles en esta versión
                </p>
              </div>
            </div>
            <div className="pref-theme-current">
              <span className="pref-theme-dot" aria-hidden="true" />
              <strong>{studio.name}</strong>
              <span className="pref-badge">Activo</span>
            </div>
            <div
              className="pref-swatches"
              aria-label={`Paleta ${studio.name}`}
            >
              {studio.tokens.map((token) => (
                <span
                  key={token.name}
                  className="pref-swatch"
                  style={{ background: token.value }}
                  title={token.name}
                />
              ))}
            </div>
            <p className="pref-design-note">
              Un único tema de estudio con contraste alto, movimiento
              reducido y botones táctiles de al menos 44 px. Se aplica a
              todas las pantallas del juego.
            </p>
          </section>

          <section className="pref-card" aria-labelledby="pref-update-title">
            <div className="pref-head">
              <span className="pref-ico" aria-hidden="true">
                ⬇️
              </span>
              <div>
                <h3 id="pref-update-title">Actualizaciones</h3>
                <p className="pref-sub">Versión actual: v{APP_VERSION}</p>
              </div>
            </div>
            <p
              className={`pref-status ${
                status === "error"
                  ? "bad"
                  : status === "up-to-date"
                    ? "ok"
                    : "info"
              }`}
              role="status"
              aria-live="polite"
            >
              {updateMessage}
            </p>
            {status === "downloading" && (
              <div
                className="pref-progress"
                role="progressbar"
                aria-label="Progreso de descarga"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress * 100)}
              >
                <span style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>
            )}
            {error && status !== "error" && (
              <p className="pref-status bad" role="alert">
                {error}
              </p>
            )}
            {release && (
              <div className="pref-release">
                <p>
                  <strong>v{release.latestVersion}</strong>
                  {release.apk?.size
                    ? ` · APK de ${formatBytes(release.apk.size)}`
                    : ""}
                  {release.publishedAt
                    ? ` · ${new Date(release.publishedAt).toLocaleDateString(
                        "es-PE",
                        { day: "numeric", month: "short", year: "numeric" },
                      )}`
                    : ""}
                </p>
                {release.notes && (
                  <p className="pref-release-notes">{release.notes}</p>
                )}
              </div>
            )}
            <div className="pref-actions">
              {!native && release && (
                <button
                  type="button"
                  className="pref-btn pref-btn-primary"
                  onClick={openRelease}
                >
                  Abrir release y descargar APK
                </button>
              )}
              {native && release && status === "available" && (
                <button
                  type="button"
                  className="pref-btn pref-btn-primary"
                  onClick={startUpdate}
                >
                  Descargar actualización
                </button>
              )}
              {native && release && status === "downloading" && (
                <button
                  type="button"
                  className="pref-btn pref-btn-primary"
                  disabled
                >
                  Descargando…
                </button>
              )}
              {native &&
                release &&
                (status === "downloaded" ||
                  status === "permission_required" ||
                  status === "installing") && (
                  <button
                    type="button"
                    className="pref-btn pref-btn-primary"
                    onClick={installUpdate}
                    disabled={status === "installing"}
                  >
                    {status === "permission_required"
                      ? "Ya lo permití, instalar"
                      : status === "installing"
                        ? "Abriendo instalador…"
                        : "Instalar actualización"}
                  </button>
                )}
              {canRetryDownload && (
                <button
                  type="button"
                  className="pref-btn pref-btn-primary"
                  onClick={startUpdate}
                >
                  Reintentar descarga
                </button>
              )}
              {canRetryInstall && (
                <button
                  type="button"
                  className="pref-btn pref-btn-primary"
                  onClick={installUpdate}
                >
                  Reintentar instalación
                </button>
              )}
              <button
                type="button"
                className="pref-btn"
                onClick={checkForUpdates}
                disabled={checkBusy}
              >
                {status === "checking"
                  ? "Buscando actualizaciones…"
                  : "Buscar actualizaciones"}
              </button>
              {release && (
                <button
                  type="button"
                  className="pref-btn"
                  onClick={openRelease}
                >
                  Ver notas en GitHub
                </button>
              )}
            </div>
            {checkedAt && (
              <p className="pref-footnote">
                Última consulta: {formatCheckedAt(checkedAt)}
              </p>
            )}
            <p className="pref-footnote">
              {native
                ? "La app consulta la última release de GitHub, descarga el APK solo tras tu confirmación y abre el instalador del sistema. Vos decidís si instalarlo."
                : "En el navegador solo consultamos y enlazamos la release. El APK se descarga e instala manualmente desde el enlace oficial."}
            </p>
          </section>

          <section className="pref-card" aria-labelledby="pref-backup-title">
            <div className="pref-head">
              <span className="pref-ico" aria-hidden="true">
                💾
              </span>
              <div>
                <h3 id="pref-backup-title">Respaldo de datos</h3>
                <p className="pref-sub">
                  {playerCount} jugadores · {packageCount} paquetes de
                  palabras
                </p>
              </div>
            </div>
            <p className="pref-copy">
              Exportá tu configuración, jugadores y paquetes a un archivo
              JSON. Se guarda en la carpeta Descargas
              {native ? "/Fake Impostor" : " del navegador"}. Al restaurar,
              tus datos actuales se reemplazan.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="pref-file-input"
              aria-label="Elegir archivo de respaldo JSON"
              onChange={handleFileSelected}
            />
            <div className="pref-actions">
              <button
                type="button"
                className="pref-btn pref-btn-primary"
                onClick={handleExport}
                disabled={exporting}
              >
                {exporting ? "Guardando respaldo…" : "Exportar respaldo"}
              </button>
              <button
                type="button"
                className="pref-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                Restaurar desde archivo
              </button>
            </div>
            {backupStatus && (
              <p
                className={`pref-status ${backupStatus.tone}`}
                role="status"
                aria-live="polite"
              >
                {backupStatus.text}
              </p>
            )}
            {pendingRestore && (
              <div
                className="pref-confirm"
                role="alertdialog"
                aria-label="Confirmar restauración"
              >
                <p>
                  <strong>¿Restaurar {pendingRestore.fileName}?</strong>
                </p>
                <p>
                  Respaldo del{" "}
                  {formatExportDate(pendingRestore.exportedAt) ||
                    "sin fecha"}
                  : {pendingRestore.state.players.length} jugadores y{" "}
                  {pendingRestore.state.packages.length} paquetes. Esto
                  reemplaza tus datos actuales.
                </p>
                <div className="pref-actions">
                  <button
                    type="button"
                    className="pref-btn pref-btn-primary"
                    onClick={confirmRestore}
                  >
                    Sí, restaurar
                  </button>
                  <button
                    type="button"
                    className="pref-btn"
                    onClick={() => setPendingRestore(null)}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="pref-card" aria-labelledby="pref-system-title">
            <div className="pref-head">
              <span className="pref-ico" aria-hidden="true">
                📱
              </span>
              <div>
                <h3 id="pref-system-title">Sistema</h3>
                <p className="pref-sub">Inicio automático en Android</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={native && autoStart}
              className={`pref-toggle-row${native ? "" : " is-disabled"}`}
              onClick={toggleAutoStart}
              disabled={!native || autoStartBusy}
            >
              <span>
                <strong>Abrir al iniciar el dispositivo</strong>
                <small>
                  {native
                    ? "Se aplica la próxima vez que se encienda el teléfono."
                    : "Disponible solo en la app para Android."}
                </small>
              </span>
              <span
                className={`pref-switch${autoStart ? " on" : ""}`}
                aria-hidden="true"
              >
                <span />
              </span>
            </button>
            {autoStartError && (
              <p className="pref-status bad" role="alert">
                {autoStartError}
              </p>
            )}
            <p className="pref-footnote">
              En Android 10 o superior, y según el fabricante, el sistema
              puede bloquear la apertura automática tras el arranque. Si
              ocurre, abrí Fake Impostor manualmente; tus datos siguen
              guardados.
            </p>
          </section>

          <section
            className="pref-card pref-support"
            aria-labelledby="pref-support-title"
          >
            <p className="studio-kicker">Apoyo voluntario</p>
            <h3 id="pref-support-title">Bancá el proyecto</h3>
            <p className="pref-copy">
              Fake Impostor es gratis y sin anuncios. Si querés apoyar su
              desarrollo, podés escanear este QR. El apoyo es voluntario y
              no desbloquea funciones ni cambia el juego.
            </p>
            <div
              className={`pref-qr-wrap${qrOpen ? " is-open" : ""}`}
              onClick={() => setQrOpen((open) => !open)}
            >
              <img
                src={apoyoQr}
                alt="Código QR de apoyo voluntario al proyecto Fake Impostor"
                className="pref-qr"
                width={qrOpen ? 300 : 200}
                height={qrOpen ? 300 : 200}
              />
            </div>
            <div className="pref-actions">
              <button
                type="button"
                className="pref-btn pref-btn-primary"
                onClick={handleDownloadQr}
                disabled={qrDownloading}
              >
                {qrDownloading ? "Descargando QR…" : "Descargar QR"}
              </button>
              <a
                className="pref-btn"
                href={KOFI_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Apoyar en Ko-fi
              </a>
              <button
                type="button"
                className="pref-btn"
                onClick={() => setQrOpen((open) => !open)}
                aria-expanded={qrOpen}
              >
                {qrOpen ? "Reducir QR" : "Ampliar QR"}
              </button>
            </div>
            {qrStatus && (
              <p className={`pref-status ${qrStatus.tone}`} role="status">
                {qrStatus.text}
              </p>
            )}
            <p className="pref-footnote">
              También podés escribirme o revisar el código en el{" "}
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                repositorio de GitHub
              </a>
              .
            </p>
            <a
              className="pref-author pref-author-link"
              href={AUTHOR_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Hecho por eddydktslorp · Licencia PolyForm Noncommercial 1.0.0
            </a>
          </section>
        </div>

        <footer className="studio-screen-footer">
          <span>
            Fake Impostor v{APP_VERSION} · Estudio {studio.name}
          </span>
          <span>Datos guardados solo en este dispositivo.</span>
        </footer>
      </div>
    </div>
  );
});
