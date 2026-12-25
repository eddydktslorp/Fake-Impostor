import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { GhostLogo } from "../components/ui.jsx";
import { ROLE_CONFIG } from "../game/constants.js";
import { getPlayerLabel } from "../game/rules.js";

const CARD_HEIGHT = 390;
const SWIPE_THRESHOLD = 45;
const MAX_DRAG = CARD_HEIGHT * 0.9;

const clampDrag = (distance) =>
  Math.max(-MAX_DRAG, Math.min(0, distance));

function RoleDetails({ assignment }) {
  const role = assignment.rol;

  if (role === "civil") {
    return (
      <>
        <p className="role-caption">TU PALABRA</p>
        <p className="role-word">{assignment.mostrar}</p>
      </>
    );
  }

  if (role === "impostor") {
    return (
      <>
        <p className="role-caption">
          {assignment.mostrar ? "TU PISTA" : "SIN PISTA"}
        </p>
        <p
          className="role-word role-word--hint"
          style={{
            color: assignment.mostrar
              ? "var(--det)"
              : "var(--ink-3)",
          }}
        >
          {assignment.mostrar ?? "???"}
        </p>
        <p className="role-warning">
          ⚠ No reveles que eres el impostor
        </p>
      </>
    );
  }

  if (role === "detective") {
    return (
      <>
        <p
          className="role-caption"
          style={{ color: "var(--det)" }}
        >
          {assignment.esBlancoDetective
            ? "DETECTIVE + BLANCO"
            : "TU PALABRA"}
        </p>
        <p
          className="role-word role-word--hint"
          style={{
            fontSize: assignment.esBlancoDetective ? 17 : undefined,
            fontWeight: assignment.esBlancoDetective ? 700 : 400,
            color: assignment.esBlancoDetective
              ? "var(--blanc)"
              : undefined,
          }}
        >
          {assignment.esBlancoDetective
            ? "Sin palabra — adivina en el debate"
            : assignment.mostrar}
        </p>
        <div className="sep role-divider" />
        <p
          className="role-caption"
          style={{ color: "var(--det)" }}
        >
          PISTA DEL IMPOSTOR
        </p>
        <p className="role-detective-hint">
          {assignment.pistaImpostor}
        </p>
        {assignment.esBlancoDetective && (
          <p className="role-footnote">
            Guía sin revelar que eres detective
          </p>
        )}
      </>
    );
  }

  if (role === "blind") {
    return (
      <>
        <p className="role-caption">TU PALABRA</p>
        <p className="role-word">{assignment.mostrar}</p>
        <p className="role-footnote">
          Puede diferir de la de otros impostores
        </p>
      </>
    );
  }

  return (
    <>
      <p className="role-caption">TU ROL</p>
      <p className="role-word role-word--white">
        Sin palabra asignada
      </p>
      <p className="role-footnote">
        Escucha e intenta adivinar la palabra
      </p>
    </>
  );
}

export const RoleRevealScreen = memo(function RoleRevealScreen({
  player,
  assignment,
  isLast,
  onNext,
  onStartDebate,
}) {
  const frontRef = useRef(null);
  const backRef = useRef(null);
  const drag = useRef({
    active: false,
    pointerId: null,
    startY: 0,
    distance: 0,
  });
  const hasRevealedRef = useRef(false);
  const keyboardPeek = useRef(false);
  const revealTimer = useRef(null);
  const [hasRevealed, setHasRevealed] = useState(false);
  const [peeking, setPeeking] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const role = ROLE_CONFIG[assignment.rol] ?? ROLE_CONFIG.civil;

  useEffect(
    () => () => {
      clearTimeout(revealTimer.current);
    },
    [],
  );

  const finishPeek = useCallback((passed) => {
    const front = frontRef.current;
    const back = backRef.current;
    if (front) {
      front.style.transition =
        "transform .48s cubic-bezier(.34,1.56,.64,1), opacity .22s ease";
      front.style.transform = "translateY(0px)";
      front.style.opacity = "1";
    }
    if (back) {
      back.style.transition = "opacity .22s ease";
      back.style.opacity = "0";
    }
    setPeeking(false);
    if (!passed || hasRevealedRef.current) return;
    hasRevealedRef.current = true;
    setHasRevealed(true);
    clearTimeout(revealTimer.current);
    revealTimer.current = setTimeout(
      () => setShowNext(true),
      260,
    );
  }, []);

  const finishDrag = useCallback(
    (cancelled = false) => {
      const state = drag.current;
      if (!state.active) return;
      const passed =
        !cancelled && Math.abs(state.distance) >= SWIPE_THRESHOLD;
      state.active = false;
      state.pointerId = null;
      state.distance = 0;

      finishPeek(passed);
    },
    [finishPeek],
  );

  const handlePointerDown = useCallback((event) => {
    if (
      drag.current.active ||
      keyboardPeek.current ||
      (event.pointerType === "mouse" && event.button !== 0)
    ) {
      return;
    }
    const front = frontRef.current;
    const back = backRef.current;
    if (!front || !back) return;

    drag.current = {
      active: true,
      pointerId: event.pointerId,
      startY: event.clientY,
      distance: 0,
    };
    front.style.transition = "none";
    front.style.transform = "translateY(0px)";
    front.style.opacity = "1";
    back.style.transition = "none";
    back.style.opacity = "0";
    setPeeking(true);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Algunos WebView antiguos no implementan setPointerCapture.
    }
  }, []);

  const handlePointerMove = useCallback((event) => {
    const state = drag.current;
    if (
      !state.active ||
      state.pointerId !== event.pointerId
    ) {
      return;
    }
    const distance = clampDrag(event.clientY - state.startY);
    state.distance = distance;

    const front = frontRef.current;
    const back = backRef.current;
    const progress = Math.min(
      1,
      Math.abs(distance) / SWIPE_THRESHOLD,
    );
    if (front) {
      front.style.transform = `translateY(${distance}px)`;
      front.style.opacity = String(1 - progress);
    }
    if (back) {
      back.style.opacity = String(progress);
    }
  }, []);

  const handlePointerEnd = useCallback(
    (event) => {
      const state = drag.current;
      if (
        !state.active ||
        state.pointerId !== event.pointerId
      ) {
        return;
      }
      finishDrag(event.type === "pointercancel");
    },
    [finishDrag],
  );

  const handlePointerCancel = useCallback(
    (event) => {
      const state = drag.current;
      if (
        !state.active ||
        state.pointerId !== event.pointerId
      ) {
        return;
      }
      finishDrag(true);
    },
    [finishDrag],
  );

  const startKeyboardPeek = useCallback(() => {
    if (keyboardPeek.current || drag.current.active) return;
    const front = frontRef.current;
    const back = backRef.current;
    if (!front || !back) return;
    keyboardPeek.current = true;
    setPeeking(true);
    front.style.transition =
      "transform .22s cubic-bezier(.22,1,.36,1), opacity .18s ease";
    front.style.transform = "translateY(-10px)";
    front.style.opacity = "0.08";
    back.style.transition = "opacity .18s ease";
    back.style.opacity = "1";
  }, []);

  const endKeyboardPeek = useCallback(() => {
    if (!keyboardPeek.current) return;
    keyboardPeek.current = false;
    finishPeek(true);
  }, [finishPeek]);

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) startKeyboardPeek();
    },
    [startKeyboardPeek],
  );

  const handleKeyUp = useCallback(
    (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      endKeyboardPeek();
    },
    [endKeyboardPeek],
  );

  const handleBlur = useCallback(() => {
    if (keyboardPeek.current) endKeyboardPeek();
  }, [endKeyboardPeek]);

  return (
    <div
      className="screen"
      style={{
        minHeight: "100%",
        padding:
          "calc(24px + env(safe-area-inset-top)) 20px calc(24px + env(safe-area-inset-bottom))",
        overflowX: "hidden",
      }}
    >
      <div
        className="centered-stack"
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          maxWidth: 340,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
          overflow: "visible",
        }}
      >
        <span
          className="bdg bdg-a a-fadeDown"
          style={{ fontSize: 14, padding: "6px 18px" }}
        >
          {getPlayerLabel(player)}
        </span>

        <div
          className="reveal-card"
          style={{ height: CARD_HEIGHT }}
        >
          <div
            ref={backRef}
            className={`rback ${role.bg}`}
            style={{ opacity: 0 }}
            aria-hidden={!peeking}
          >
            <div className="role-icon">
              {role.ico}
            </div>
            <div style={{ textAlign: "center" }}>
              <p
                className="role-label"
                style={{ color: role.col }}
              >
                {role.lbl}
              </p>
              <h3
                className="role-title"
                style={{
                  color: role.col,
                  textShadow: `0 0 24px ${role.glow}`,
                }}
              >
                {role.txt}
              </h3>
            </div>
            <div className="word-pill">
              <RoleDetails assignment={assignment} />
            </div>
          </div>

          <div
            ref={frontRef}
            className="rface"
            role="button"
            tabIndex={0}
            aria-hidden={peeking}
            aria-label={`${getPlayerLabel(player)}. Desliza hacia arriba o mantén pulsada Intro para mirar tu rol. La tarjeta volverá a cubrirlo al soltar.`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerCancel}
            onLostPointerCapture={handlePointerCancel}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
            onBlur={handleBlur}
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 3,
            }}
          >
            <div className="a-float">
              <GhostLogo size={80} color="#7c6dfa" />
            </div>
            <div style={{ textAlign: "center" }}>
              <h3
                style={{
                  fontFamily: "var(--serif)",
                  fontSize: 28,
                  fontStyle: "italic",
                  marginBottom: 8,
                }}
              >
                {getPlayerLabel(player)}
              </h3>
              <p style={{ fontSize: 15, color: "var(--ink-2)" }}>
                Desliza hacia arriba para mirar
              </p>
              <p style={{ fontSize: 13, color: "var(--ink-3)" }}>
                {hasRevealed
                  ? "Puedes deslizar de nuevo cuando quieras"
                  : "Suelta y la tarjeta volverá a cubrirlo"}
              </p>
            </div>
            <div
              className="swipe-arrows"
              aria-hidden="true"
            >
              <span style={{ opacity: 0.25, animationDelay: ".35s" }}>
                ↑
              </span>
              <span style={{ opacity: 0.5, animationDelay: ".18s" }}>
                ↑
              </span>
              <span style={{ opacity: 0.85 }}>↑</span>
            </div>
            <div className="reveal-secret-note">
              🔒 No muestres la pantalla a nadie
            </div>
          </div>
        </div>

        <div
          style={{
            width: "100%",
            minHeight: 82,
            display: "flex",
            alignItems: "center",
          }}
        >
          {showNext && (
            <div
              className="a-pop"
              style={{
                width: "100%",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              {isLast ? (
                <button
                  type="button"
                  className="btn btn-success w100"
                  style={{ fontSize: 18 }}
                  onClick={onStartDebate}
                >
                  🚀 &nbsp;¡Empezar debate!
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-civil w100"
                  style={{ fontSize: 17 }}
                  onClick={onNext}
                >
                  Siguiente jugador →
                </button>
              )}
              <p
                style={{
                  fontSize: 12,
                  color: "var(--ink-3)",
                  textAlign: "center",
                }}
              >
                {isLast
                  ? "Cuando todos estén listos, empezad a debatir"
                  : "Pasa el teléfono al siguiente"}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
