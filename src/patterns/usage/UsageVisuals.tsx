import { TriangleAlert } from "lucide-react";
import { useId, type CSSProperties, type ReactNode } from "react";
import { cn } from "../../class_names";
import type { UsageDisplay } from "./usage_model";
import { usageTailTone, usageTone } from "./usage_tone";
import "./usage_panel.css";

const DIAL_RADIUS = 36;
const DIAL_CIRCUMFERENCE = 2 * Math.PI * DIAL_RADIUS;
const DIAL_SWEEP = 240;
const DIAL_START = 150;
const DIAL_ARC = DIAL_CIRCUMFERENCE * (DIAL_SWEEP / 360);
const DIAL_TICKS = 12;

const dialStartRad = (DIAL_START * Math.PI) / 180;
const dialEndRad = ((DIAL_START + DIAL_SWEEP) * Math.PI) / 180;
const DIAL_PATH = `M ${(48 + DIAL_RADIUS * Math.cos(dialStartRad)).toFixed(2)} ${(48 + DIAL_RADIUS * Math.sin(dialStartRad)).toFixed(2)} A ${DIAL_RADIUS} ${DIAL_RADIUS} 0 1 1 ${(48 + DIAL_RADIUS * Math.cos(dialEndRad)).toFixed(2)} ${(48 + DIAL_RADIUS * Math.sin(dialEndRad)).toFixed(2)}`;

/**
 * A 240° chronograph-style radial gauge for an agent's headline quota reading.
 * Color always reflects actual quota pressure (used%), while arc sweep reflects the displayed unit.
 */
export function UsageRadialGauge({
  displayPercent,
  usedPercent,
  display,
  blocked = false,
  error = false,
  animKey,
}: {
  /** Displayed percentage (0–100), or null when no active window exists. */
  displayPercent: number | null;
  /** Actual used percentage (0–100), driving semantic pressure color. */
  usedPercent: number;
  display: UsageDisplay;
  blocked?: boolean;
  error?: boolean;
  /** Changes when switching agents or units so the center figure animates cleanly. */
  animKey?: string;
}) {
  const gradientId = useId();
  const hasValue = displayPercent !== null;
  const clamped = hasValue ? Math.min(100, Math.max(0, displayPercent)) : 0;
  const fraction = clamped / 100;
  const visibleFraction = clamped > 0 ? Math.max(0.02, fraction) : 0;
  const dashOffset = DIAL_ARC * (1 - visibleFraction);
  const tone = error ? "var(--tone-failed)" : usageTone(usedPercent, blocked);
  const tail = error ? "var(--color-tone-orange)" : usageTailTone(usedPercent, blocked);
  const tipAngle = DIAL_START + visibleFraction * DIAL_SWEEP;

  return (
    <div
      className="relative flex size-20 shrink-0 items-center justify-center select-none"
      style={
        {
          "--usage-tone": tone,
          "--usage-tail": tail,
        } as CSSProperties
      }
    >
      <svg
        viewBox="0 0 96 96"
        aria-hidden="true"
        className="size-full overflow-visible"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={tail} />
            <stop offset="100%" stopColor={tone} />
          </linearGradient>
        </defs>

        {/* Precision perimeter ticks along the 240° sweep */}
        {Array.from({ length: DIAL_TICKS + 1 }, (_, index) => {
          const tickFraction = index / DIAL_TICKS;
          const angle = ((DIAL_START + tickFraction * DIAL_SWEEP) * Math.PI) / 180;
          const major = index % 3 === 0;
          const inner = major ? 42.5 : 43.5;
          const outer = major ? 46 : 45.2;
          const lit = hasValue && clamped > 0 && tickFraction <= fraction + 0.001;
          return (
            <line
              key={index}
              x1={48 + inner * Math.cos(angle)}
              y1={48 + inner * Math.sin(angle)}
              x2={48 + outer * Math.cos(angle)}
              y2={48 + outer * Math.sin(angle)}
              stroke={lit ? tone : "currentColor"}
              strokeWidth={major ? 1.4 : 1}
              strokeLinecap="round"
              opacity={lit ? 0.75 : major ? 0.24 : 0.12}
            />
          );
        })}

        {/* Track arc spanning the exact 240° sweep */}
        <path
          d={DIAL_PATH}
          fill="none"
          stroke="currentColor"
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={hasValue ? undefined : "3 5"}
          className={error ? "text-[var(--tone-failed)]/25" : "text-cream/10"}
        />

        {/* Active luminous gradient arc */}
        {hasValue && (
          <path
            d={DIAL_PATH}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={DIAL_ARC}
            strokeDashoffset={dashOffset}
            opacity={clamped > 0 ? 1 : 0}
            className="misty-usage-arc"
          />
        )}

        {/* Glowing leading tip orbiting along the arc */}
        {hasValue && clamped > 0 && (
          <g
            className="misty-usage-tip"
            style={{
              transform: `rotate(${tipAngle}deg)`,
              transformOrigin: "48px 48px",
            }}
          >
            <circle cx={48 + DIAL_RADIUS} cy={48} r={6.5} fill={tone} opacity={0.28} />
            <circle cx={48 + DIAL_RADIUS} cy={48} r={2.4} fill="var(--color-art-white)" />
          </g>
        )}
      </svg>

      {/* Center numeric readout */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-1">
        {hasValue ? (
          <>
            <span
              key={animKey ?? `${display}-${clamped}`}
              className="misty-usage-figure text-title leading-none font-semibold tracking-tight text-cream-bright tabular-nums"
            >
              {clamped}%
            </span>
            <span className="mt-0.5 text-micro leading-none text-cream-muted">
              {display === "used" ? "used" : "left"}
            </span>
          </>
        ) : error ? (
          <TriangleAlert aria-hidden className="size-5 text-[var(--tone-failed)]" />
        ) : (
          <span className="text-title leading-none font-medium text-cream-muted tabular-nums">
            --
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * A luminous gradient quota bar with subtle quartile ticks and an animated sheen near capacity.
 */
export function UsageGradientBar({
  label,
  displayPercent,
  usedPercent,
  blocked = false,
  size = "md",
  decorative = false,
  className,
}: {
  label: string;
  /** Displayed percentage (0–100), controlling the fill length and ARIA value. */
  displayPercent: number;
  /** Actual used percentage (0–100), driving the pressure gradient. */
  usedPercent: number;
  blocked?: boolean;
  size?: "sm" | "md";
  /** Visual-only preview bar (omits ARIA meter role). */
  decorative?: boolean;
  className?: string;
}) {
  const clamped = Math.round(Math.min(100, Math.max(0, Number.isFinite(displayPercent) ? displayPercent : 0)));
  const fillPercent = clamped > 0 ? Math.max(3, clamped) : 0;
  const hot = blocked || usedPercent >= 80;
  const tone = usageTone(usedPercent, blocked);
  const tail = usageTailTone(usedPercent, blocked);

  return (
    <div
      role={decorative ? undefined : "meter"}
      aria-hidden={decorative ? "true" : undefined}
      aria-label={decorative ? undefined : label}
      aria-valuemin={decorative ? undefined : 0}
      aria-valuemax={decorative ? undefined : 100}
      aria-valuenow={decorative ? undefined : clamped}
      data-slot="usage-meter"
      data-hot={hot ? "true" : undefined}
      className={cn(
        "misty-usage-bar-track w-full",
        size === "sm" ? "h-1.5" : "h-2",
        className,
      )}
      style={
        {
          "--usage-tone": tone,
          "--usage-tail": tail,
          "--usage-fill": `${fillPercent}%`,
        } as CSSProperties
      }
    >
      <span
        aria-hidden="true"
        className="misty-usage-bar-fill"
        style={{ opacity: clamped > 0 ? 1 : 0 }}
      >
        <span className="misty-usage-bar-sheen" />
      </span>
      {size === "md" && (
        <>
          <span aria-hidden="true" className="misty-usage-bar-tick left-1/4" />
          <span aria-hidden="true" className="misty-usage-bar-tick left-1/2" />
          <span aria-hidden="true" className="misty-usage-bar-tick left-3/4" />
        </>
      )}
    </div>
  );
}

const RING_RADIUS = 15;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * An agent's real logo framed inside a compact live circular progress ring, for fleet overviews.
 */
export function AgentRingBadge({
  icon,
  displayPercent,
  usedPercent,
  blocked = false,
  error = false,
  dimmed = false,
}: {
  icon: ReactNode;
  displayPercent: number | null;
  usedPercent: number;
  blocked?: boolean;
  error?: boolean;
  dimmed?: boolean;
}) {
  const hasValue = displayPercent !== null;
  const clamped = hasValue ? Math.min(100, Math.max(0, displayPercent)) : 0;
  const fillFraction = clamped > 0 ? Math.max(0.04, clamped / 100) : 0;
  const tone = error ? "var(--tone-failed)" : usageTone(usedPercent, blocked);

  return (
    <div
      className={cn(
        "relative flex size-9 shrink-0 items-center justify-center",
        dimmed && "opacity-45",
      )}
    >
      <svg viewBox="0 0 36 36" aria-hidden="true" className="size-full">
        <circle
          cx={18}
          cy={18}
          r={RING_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeDasharray={hasValue || error ? undefined : "2.5 3"}
          className={error ? "text-[var(--tone-failed)]/55" : "text-cream/12"}
        />
        {hasValue && clamped > 0 && (
          <circle
            cx={18}
            cy={18}
            r={RING_RADIUS}
            fill="none"
            stroke={tone}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={RING_CIRCUMFERENCE * (1 - fillFraction)}
            transform="rotate(-90 18 18)"
            className="misty-usage-ring-arc"
          />
        )}
      </svg>
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
        {icon}
      </span>
    </div>
  );
}
