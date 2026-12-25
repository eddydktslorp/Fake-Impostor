import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Toggle } from "../../components/ui.jsx";
import { buildAiPrompt, parseAiPackage } from "../../game/ai.js";
import {
  DEFAULT_PACKAGES,
  LIMITS,
} from "../../game/constants.js";
import {
  cleanText,
  cleanWords,
  createPackageId,
} from "../../game/rules.js";
import { copyText } from "../../lib/clipboard.js";

const EMPTY_HINTS = ["", "", "", ""];

const sanitizeHints = (hints) =>
  hints
    .map((hint) => cleanText(hint, LIMITS.maxHintLength))
    .filter(Boolean)
    .slice(0, LIMITS.maxHintsPerWord);

function WordsTab({
  packages,
  setPackages,
  onResetScroll,
}) {
  const [view, setView] = useState("list");
  const [query, setQuery] = useState("");
  const changeView = useCallback(
    (nextView) => {
      setView(nextView);
      onResetScroll?.();
    },
    [onResetScroll],
  );
  const [packageName, setPackageName] = useState("");
  const [wordInput, setWordInput] = useState("");
  const [hints, setHints] = useState(EMPTY_HINTS);
  const [words, setWords] = useState([]);
  const [manualError, setManualError] = useState("");

  const [topic, setTopic] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [aiPreview, setAiPreview] = useState(null);
  const [parseError, setParseError] = useState("");
  const [copyStatus, setCopyStatus] = useState("idle");
  const copyTimer = useRef(null);

  const [editId, setEditId] = useState(null);
  const [editWords, setEditWords] = useState([]);

  useEffect(
    () => () => {
      clearTimeout(copyTimer.current);
    },
    [],
  );

  const prompt = useMemo(
    () => buildAiPrompt(topic),
    [topic],
  );
  const editingPackage = packages.find(
    (pack) => String(pack.id) === String(editId),
  );
  const normalizedQuery = cleanText(
    query,
    40,
  ).toLocaleLowerCase("es");
  const visiblePackages = useMemo(() => {
    if (!normalizedQuery) return packages;
    return packages.filter(
      (pack) =>
        pack.nom
          .toLocaleLowerCase("es")
          .includes(normalizedQuery) ||
        pack.palabras.some((word) =>
          word.p
            .toLocaleLowerCase("es")
            .includes(normalizedQuery),
        ),
    );
  }, [normalizedQuery, packages]);
  const totalWords = useMemo(
    () =>
      packages.reduce(
        (total, pack) => total + pack.palabras.length,
        0,
      ),
    [packages],
  );

  const goToList = () => {
    changeView("list");
    setManualError("");
    setParseError("");
    setAiPreview(null);
  };

  const copyPrompt = async () => {
    if (!topic.trim()) return;
    const copied = await copyText(prompt);
    setCopyStatus(copied ? "ok" : "error");
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(
      () => setCopyStatus("idle"),
      2200,
    );
  };

  const resetManualForm = () => {
    setPackageName("");
    setWordInput("");
    setHints(EMPTY_HINTS);
    setWords([]);
    setManualError("");
  };

  const addWord = () => {
    const word = cleanText(
      wordInput,
      LIMITS.maxWordLength,
    );
    if (!word) return;
    if (
      words.some(
        (item) =>
          item.p.toLocaleLowerCase("es") ===
          word.toLocaleLowerCase("es"),
      )
    ) {
      setManualError("Esa palabra ya está en el paquete.");
      return;
    }
    setWords((previous) => [
      ...previous,
      { p: word, h: sanitizeHints(hints) },
    ]);
    setWordInput("");
    setHints(EMPTY_HINTS);
    setManualError("");
  };

  const saveManualPackage = () => {
    const name = cleanText(
      packageName,
      LIMITS.maxPackageNameLength,
    );
    if (!name || words.length < 2) return;
    setPackages((previous) => [
      ...previous,
      {
        id: createPackageId(previous),
        nom: name,
        activo: true,
        builtin: false,
        palabras: words,
      },
    ]);
    resetManualForm();
    setQuery("");
    changeView("list");
  };

  const parseResponse = () => {
    setParseError("");
    setAiPreview(null);
    try {
      setAiPreview(parseAiPackage(aiResponse));
    } catch (error) {
      setParseError(
        error instanceof Error
          ? error.message
          : "No se pudo leer la respuesta.",
      );
    }
  };

  const saveAiPackage = () => {
    if (!aiPreview) return;
    setPackages((previous) => [
      ...previous,
      {
        id: createPackageId(previous),
        nom: aiPreview.nombre,
        activo: true,
        builtin: false,
        palabras: aiPreview.palabras,
      },
    ]);
    setAiPreview(null);
    setAiResponse("");
    setTopic("");
    setParseError("");
    setQuery("");
    changeView("list");
  };

  const openEditor = useCallback((pack) => {
    setEditId(pack.id);
    setEditWords(
      cleanWords(pack.palabras).map((word) => ({
        p: word.p,
        h: [...word.h],
      })),
    );
    changeView("edit");
  }, [changeView]);

  const saveEdition = () => {
    if (!editingPackage || editWords.length < 2) return;
    setPackages((previous) =>
      previous.map((pack) =>
        String(pack.id) === String(editId)
          ? {
              ...pack,
              palabras: editWords.map((word) => ({
                p: word.p,
                h: [...word.h],
              })),
            }
          : pack,
      ),
    );
    changeView("list");
  };

  const removePackage = useCallback(
    (pack) => {
      if (pack.builtin) return;
      if (
        typeof window !== "undefined" &&
        !window.confirm(
          `¿Eliminar el paquete «${pack.nom}»?`,
        )
      ) {
        return;
      }
      setPackages((previous) =>
        previous.filter(
          (item) => String(item.id) !== String(pack.id),
        ),
      );
    },
    [setPackages],
  );

  const restoreBuiltinPackage = useCallback(
    (pack) => {
      const fallback = DEFAULT_PACKAGES.find(
        (item) => item.id === pack.id,
      );
      if (!fallback) return;
      if (
        typeof window !== "undefined" &&
        !window.confirm(
          `¿Restaurar «${pack.nom}»? Se perderán los cambios en sus palabras.`,
        )
      ) {
        return;
      }
      setPackages((previous) =>
        previous.map((item) =>
          String(item.id) === String(pack.id)
            ? {
                ...item,
                nom: fallback.nom,
                palabras: fallback.palabras.map(
                  (word) => ({
                    p: word.p,
                    h: [...word.h],
                  }),
                ),
              }
            : item,
        ),
      );
    },
    [setPackages],
  );

  if (view === "manual") {
    return (
      <div
        className="card-glass a-scaleIn"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 13,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 2,
          }}
        >
          <button
            type="button"
            className="btn-sq"
            aria-label="Volver a paquetes"
            onClick={() => {
              resetManualForm();
              goToList();
            }}
            style={{ fontSize: 15 }}
          >
            ←
          </button>
          <p style={{ fontWeight: 800, fontSize: 17 }}>
            ✍️ Paquete manual
          </p>
        </div>
        <input
          className="inp"
          aria-label="Nombre del paquete"
          placeholder="Nombre (ej: 🎵 Música)"
          autoComplete="off"
          maxLength={LIMITS.maxPackageNameLength}
          value={packageName}
          onChange={(event) =>
            setPackageName(event.target.value)
          }
        />
        <div
          style={{
            background: "rgba(255,255,255,.03)",
            borderRadius: 14,
            padding: 14,
          }}
        >
          <p className="lbl">Añadir palabra</p>
          <input
            className="inp"
            aria-label="Palabra nueva"
            placeholder="Palabra"
            autoComplete="off"
            maxLength={LIMITS.maxWordLength}
            value={wordInput}
            onChange={(event) => {
              setWordInput(event.target.value);
              setManualError("");
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") addWord();
            }}
            style={{ marginBottom: 8 }}
          />
          {hints.map((hint, index) => (
            <input
              key={index}
              className="inp"
              aria-label={`Pista ${index + 1} opcional`}
              placeholder={`Pista ${index + 1} (opcional)`}
              autoComplete="off"
              maxLength={LIMITS.maxHintLength}
              value={hint}
              onChange={(event) => {
                const value = event.target.value;
                setHints((previous) =>
                  previous.map((item, itemIndex) =>
                    itemIndex === index ? value : item,
                  ),
                );
              }}
              style={{ marginBottom: index < 3 ? 7 : 0 }}
            />
          ))}
          <button
            type="button"
            className="btn btn-ghost"
            style={{
              marginTop: 10,
              fontSize: 14,
              padding: "9px 18px",
            }}
            disabled={!wordInput.trim()}
            onClick={addWord}
          >
            + Añadir palabra
          </button>
        </div>
        {manualError && (
          <p
            role="alert"
            style={{
              color: "#fca5a5",
              fontSize: 13,
              padding: "0 2px",
            }}
          >
            ⚠ {manualError}
          </p>
        )}
        {words.length > 0 && (
          <div>
            <p className="lbl">
              Añadidas ({words.length})
            </p>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 6,
              }}
            >
              {words.map((word) => (
                <span
                  key={word.p}
                  className="bdg bdg-a"
                >
                  {word.p}
                </span>
              ))}
            </div>
          </div>
        )}
        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ flex: 1 }}
            onClick={() => {
              resetManualForm();
              goToList();
            }}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1, fontSize: 15 }}
            disabled={
              !packageName.trim() || words.length < 2
            }
            onClick={saveManualPackage}
          >
            Guardar
          </button>
        </div>
        {words.length < 2 && (
          <p
            style={{
              fontSize: 12,
              color: "var(--ink-3)",
              textAlign: "center",
            }}
          >
            Añade al menos 2 palabras distintas.
          </p>
        )}
      </div>
    );
  }

  if (view === "ai") {
    return (
      <div
        className="a-scaleIn"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <button
            type="button"
            className="btn-sq"
            aria-label="Volver a paquetes"
            onClick={goToList}
            style={{ fontSize: 15 }}
          >
            ←
          </button>
          <p style={{ fontWeight: 800, fontSize: 17 }}>
            ✨ Generar con IA
          </p>
        </div>
        <div
          className="card-glass"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span
              className="bdg bdg-a"
              style={{
                fontSize: 11,
                minWidth: 24,
                justifyContent: "center",
              }}
            >
              1
            </span>
            <span style={{ fontWeight: 700, fontSize: 15 }}>
              Escribe el tema
            </span>
          </div>
          <input
            className="inp"
            aria-label="Tema para el paquete"
            placeholder="Ej: deportes olímpicos, películas de terror…"
            autoComplete="off"
            maxLength={60}
            value={topic}
            onChange={(event) =>
              setTopic(event.target.value)
            }
          />
          {topic.trim() && (
            <div>
              <p className="lbl">
                Prompt — cópialo en tu IA de confianza
              </p>
              <div className="prompt-box">
                {prompt}
                <button
                  type="button"
                  className="copy-btn"
                  onClick={copyPrompt}
                >
                  {copyStatus === "ok"
                    ? "✓ Copiado"
                    : copyStatus === "error"
                      ? "No se pudo copiar"
                      : "Copiar"}
                </button>
              </div>
              <p
                style={{
                  fontSize: 11,
                  color: "var(--ink-3)",
                  marginTop: 8,
                }}
              >
                La app no se conecta a ninguna IA. Pega la
                respuesta abajo.
              </p>
            </div>
          )}
        </div>
        <div
          className="card-glass"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span
              className="bdg bdg-a"
              style={{
                fontSize: 11,
                minWidth: 24,
                justifyContent: "center",
              }}
            >
              2
            </span>
            <span style={{ fontWeight: 700, fontSize: 15 }}>
              Pega la respuesta
            </span>
          </div>
          <textarea
            className="ai-textarea"
            aria-label="Respuesta JSON de la IA"
            placeholder={'Pega aquí el JSON...\n\n{\n  "nombre": "🏅 Deportes",\n  "palabras": [...]\n}'}
            value={aiResponse}
            onChange={(event) => {
              setAiResponse(event.target.value);
              setAiPreview(null);
              setParseError("");
            }}
          />
          {parseError && (
            <div
              role="alert"
              style={{
                background: "var(--imp-dim)",
                border: "1px solid var(--imp-border)",
                borderRadius: 10,
                padding: "10px 14px",
                fontSize: 13,
                color: "#fca5a5",
              }}
            >
              ⚠️ {parseError}
            </div>
          )}
          <button
            type="button"
            className="btn btn-ghost w100"
            disabled={!aiResponse.trim()}
            onClick={parseResponse}
          >
            🔍 Leer respuesta
          </button>
        </div>
        {aiPreview && (
          <div
            className="card-glass a-scaleIn"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              border: "1px solid rgba(31,218,139,.38)",
              background:
                "linear-gradient(145deg,rgba(31,218,139,.09),rgba(31,218,139,.04))",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <span
                className="bdg bdg-g"
                style={{ fontSize: 11 }}
              >
                3
              </span>
              <span style={{ fontWeight: 700, fontSize: 15 }}>
                Vista previa
              </span>
            </div>
            <div
              style={{
                background: "rgba(0,0,0,.3)",
                borderRadius: 12,
                padding: "12px 14px",
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <span style={{ fontSize: 22 }} aria-hidden="true">
                📦
              </span>
              <div>
                <div style={{ fontWeight: 800, fontSize: 17 }}>
                  {aiPreview.nombre}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: "var(--ink-3)",
                  }}
                >
                  {aiPreview.palabras.length} palabras
                </div>
              </div>
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 6,
              }}
            >
              {aiPreview.palabras.map((word) => (
                <div
                  key={word.p}
                  style={{
                    background: "rgba(255,255,255,.05)",
                    border: "1px solid var(--line)",
                    borderRadius: 10,
                    padding: "7px 12px",
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 14 }}>
                    {word.p}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: "var(--ink-3)",
                      marginTop: 3,
                    }}
                  >
                    {word.h.slice(0, 2).join(" · ")}
                    {word.h.length > 2 ? " …" : ""}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ flex: 1 }}
                onClick={() => {
                  setAiPreview(null);
                  setAiResponse("");
                }}
              >
                Descartar
              </button>
              <button
                type="button"
                className="btn btn-success"
                style={{ flex: 1, fontSize: 15 }}
                onClick={saveAiPackage}
              >
                💾 Guardar
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (view === "edit") {
    return (
      <div
        className="a-scaleIn"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <button
            type="button"
            className="btn-sq"
            aria-label="Volver a paquetes"
            onClick={goToList}
            style={{ fontSize: 15 }}
          >
            ←
          </button>
          <p style={{ fontWeight: 800, fontSize: 17 }}>
            ✏️ {editingPackage?.nom}
          </p>
        </div>
        <p style={{ fontSize: 12, color: "var(--ink-3)" }}>
          Toca una pista para eliminarla o borra una palabra
          completa. Deben quedar al menos 2.
        </p>
        {editWords.map((word, wordIndex) => (
          <div
            key={word.p}
            className="word-edit-row"
          >
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 15,
                  marginBottom: 7,
                }}
              >
                {word.p}
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 5,
                }}
              >
                {word.h.map((hint) => (
                  <button
                    type="button"
                    key={hint}
                    className="hint-tag"
                    aria-label={`Eliminar pista ${hint} de ${word.p}`}
                    onClick={() =>
                      setEditWords((previous) =>
                        previous.map((item, index) =>
                          index === wordIndex
                            ? {
                                ...item,
                                h: item.h.filter(
                                  (value) => value !== hint,
                                ),
                              }
                            : item,
                        ),
                      )
                    }
                  >
                    {hint} ✕
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              className="btn-sq"
              aria-label={`Eliminar la palabra ${word.p}`}
              style={{
                color: "var(--imp)",
                fontSize: 13,
                width: 32,
                height: 32,
                alignSelf: "flex-start",
              }}
              onClick={() =>
                setEditWords((previous) =>
                  previous.filter(
                    (_, index) => index !== wordIndex,
                  ),
                )
              }
            >
              🗑
            </button>
          </div>
        ))}
        <div
          style={{
            display: "flex",
            gap: 10,
            marginTop: 4,
          }}
        >
          <button
            type="button"
            className="btn btn-ghost"
            style={{ flex: 1 }}
            onClick={goToList}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-success"
            style={{ flex: 1, fontSize: 15 }}
            disabled={editWords.length < 2}
            onClick={saveEdition}
          >
            💾 Guardar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <div className="words-toolbar">
        <div className="words-search">
          <input
            className="inp words-search-input"
            aria-label="Buscar paquete o palabra"
            placeholder="🔎 Buscar paquete o palabra"
            autoComplete="off"
            maxLength={40}
            value={query}
            onChange={(event) =>
              setQuery(event.target.value)
            }
          />
          {query && (
            <button
              type="button"
              className="words-search-clear"
              aria-label="Limpiar búsqueda"
              onClick={() => setQuery("")}
            >
              ×
            </button>
          )}
        </div>
        <div className="words-actions">
          <button
            type="button"
            className="btn btn-ghost w100"
            style={{
              fontSize: 14,
              padding: "13px 8px",
              flexDirection: "column",
              gap: 4,
              height: "auto",
            }}
            onClick={() => {
              resetManualForm();
              changeView("manual");
            }}
          >
            <span style={{ fontSize: 20 }} aria-hidden="true">
              ✍️
            </span>
            <span>Manual</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost w100"
            style={{
              fontSize: 14,
              padding: "13px 8px",
              flexDirection: "column",
              gap: 4,
              height: "auto",
              background: "var(--a-dim)",
              borderColor: "rgba(124,109,250,.35)",
              color: "var(--a)",
            }}
            onClick={() => {
              setParseError("");
              setAiPreview(null);
              changeView("ai");
            }}
          >
            <span style={{ fontSize: 20 }} aria-hidden="true">
              ✨
            </span>
            <span>Generar con IA</span>
          </button>
        </div>
        <p
          className="inline-note words-summary"
          style={{ marginTop: 0 }}
        >
          {normalizedQuery
            ? `${visiblePackages.length} de ${packages.length} paquetes`
            : `${packages.length} paquetes · ${totalWords} palabras`}
        </p>
      </div>

      {visiblePackages.map((pack, index) => (
        <div
          key={pack.id}
          className="pkrow a-fadeUp"
          style={{
            animationDelay: `${Math.min(index, 8) * 0.04}s`,
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>
              {pack.nom}
            </div>
            <div
              style={{
                fontSize: 12,
                color: "var(--ink-3)",
                marginTop: 2,
              }}
            >
              {pack.palabras.length} palabras
              {pack.builtin ? " · Base" : ""}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
            }}
          >
            <button
              type="button"
              className="btn-sq"
              aria-label={`Editar ${pack.nom}`}
              style={{
                color: "var(--a)",
                fontSize: 14,
                width: 34,
                height: 34,
              }}
              onClick={() => openEditor(pack)}
            >
              ✏️
            </button>
            {pack.builtin && (
              <button
                type="button"
                className="btn-sq"
                aria-label={`Restaurar ${pack.nom}`}
                style={{
                  color: "var(--det)",
                  fontSize: 15,
                  width: 34,
                  height: 34,
                }}
                onClick={() =>
                  restoreBuiltinPackage(pack)
                }
              >
                ↺
              </button>
            )}
            {!pack.builtin && (
              <button
                type="button"
                className="btn-sq"
                aria-label={`Eliminar ${pack.nom}`}
                style={{
                  color: "var(--imp)",
                  fontSize: 14,
                  width: 34,
                  height: 34,
                }}
                onClick={() => removePackage(pack)}
              >
                🗑
              </button>
            )}
            <Toggle
              value={pack.activo}
              label={`Usar paquete ${pack.nom}`}
              onChange={(value) =>
                setPackages((previous) =>
                  previous.map((item) =>
                    String(item.id) === String(pack.id)
                      ? { ...item, activo: value }
                      : item,
                  ),
                )
              }
            />
          </div>
        </div>
      ))}
      {visiblePackages.length === 0 && (
        <p className="empty-state">
          No hay paquetes que coincidan con la búsqueda.
        </p>
      )}
    </div>
  );
}

export default memo(WordsTab);
