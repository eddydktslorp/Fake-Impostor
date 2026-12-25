import { memo } from "react";
import { initialFor } from "../game/rules.js";

export const Toggle = memo(function Toggle({
  value,
  onChange,
  label = "Activar opción",
  disabled = false,
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      aria-label={label}
      disabled={disabled}
      className={`tgl${value ? " on" : ""}`}
      onClick={() => onChange(!value)}
    >
      <span className="tgl-dot" />
    </button>
  );
});

export const Stepper = memo(function Stepper({
  value,
  onChange,
  min = 1,
  max = 99,
  label = "valor",
}) {
  return (
    <div className="stepper">
      <button
        type="button"
        className="btn-sq"
        aria-label={`Disminuir ${label}`}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
      >
        −
      </button>
      <span className="stepper-n" aria-label={`${label}: ${value}`}>
        {value}
      </span>
      <button
        type="button"
        className="btn-sq"
        aria-label={`Aumentar ${label}`}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
      >
        +
      </button>
    </div>
  );
});

export const Avatar = memo(function Avatar({ player, size = 52 }) {
  return (
    <div
      className="av"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.32),
        background: player.color,
        fontSize: Math.round(size * 0.38),
      }}
    >
      {initialFor(player)}
    </div>
  );
});

const STARS = Array.from({ length: 50 }, (_, index) => ({
  id: index,
  x: Math.random() * 100,
  y: Math.random() * 100,
  r: Math.random() * 1.6 + 0.4,
  dur: (Math.random() * 5 + 2).toFixed(1),
  delay: (Math.random() * 6).toFixed(1),
  op: (Math.random() * 0.4 + 0.07).toFixed(2),
}));
const COMPACT_STARS = STARS.slice(0, 18);

export const Stars = memo(function Stars({ compact = false }) {
  const visibleStars = compact ? COMPACT_STARS : STARS;
  return (
    <div className="stars-layer" aria-hidden="true">
      <svg width="100%" height="100%" focusable="false">
        {visibleStars.map((star) => (
          <circle
            key={star.id}
            cx={`${star.x}%`}
            cy={`${star.y}%`}
            r={star.r}
            fill="white"
          >
            <animate
              attributeName="opacity"
              values={`0;${star.op};0`}
              dur={`${star.dur}s`}
              begin={`${star.delay}s`}
              repeatCount="indefinite"
            />
          </circle>
        ))}
      </svg>
    </div>
  );
});

export const Backdrop = memo(function Backdrop({ compact = false }) {
  return (
    <>
      <Stars compact={compact} />
      <div className="grid-bg" />
      <div className="noise-bg" />
    </>
  );
});

export const GhostLogo = memo(function GhostLogo({
  size = 80,
  color = "#7c6dfa",
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={{
        filter: `drop-shadow(0 0 ${size * 0.18}px ${color}cc)`,
      }}
    >
      <path
        d="M18 44 C18 24 28 12 40 12 C52 12 62 24 62 44 L62 68 L54 62 L46 68 L40 62 L34 68 L26 62 L18 68 Z"
        fill={color}
      />
      <path
        d="M24 42 C24 27 31 17 40 17 C49 17 56 27 56 42 L56 58 L51 54 L46 58 L40 54 L34 58 L29 54 L24 58 Z"
        fill="rgba(255,255,255,.07)"
      />
      <ellipse cx="31" cy="40" rx="5.5" ry="6" fill="#04040f" />
      <ellipse cx="32.5" cy="38.5" rx="2" ry="2" fill="white" opacity=".9" />
      <ellipse cx="49" cy="40" rx="5.5" ry="6" fill="#04040f" />
      <ellipse cx="50.5" cy="38.5" rx="2" ry="2" fill="white" opacity=".9" />
      <path
        d="M34 51 Q37 55 40 51 Q43 55 46 51"
        stroke="#04040f"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      <ellipse cx="36" cy="22" rx="7" ry="4" fill="rgba(255,255,255,.18)" />
    </svg>
  );
});
