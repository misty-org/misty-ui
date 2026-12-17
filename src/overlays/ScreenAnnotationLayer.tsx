import * as React from "react";

import { cn } from "../class_names";

export type ScreenAnnotationKind =
  | "label"
  | "box"
  | "highlight"
  | "circle"
  | "ellipse"
  | "line"
  | "arrow"
  | "step"
  | "card";

export type ScreenAnnotationColor =
  | "blue"
  | "red"
  | "green"
  | "amber"
  | "orange"
  | "violet"
  | "teal"
  | "pink";

export interface ScreenAnnotationItem {
  id: number;
  kind: ScreenAnnotationKind;
  x: number;
  y: number;
  width?: number;
  height?: number;
  radius?: number;
  toX?: number;
  toY?: number;
  step?: number;
  color?: ScreenAnnotationColor | string;
  text?: string;
  keep?: boolean;
}

export interface ScreenAnnotationLayerProps {
  /** Active Freefall drawings, labels, highlights, circles, arrows, steps, and cards. */
  items: readonly ScreenAnnotationItem[];
  className?: string;
}

const EDGE_MARGIN = 12;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

const TONE_CLASSES: Record<
  ScreenAnnotationColor,
  {
    border: string;
    bgSoft: string;
    bgHighlight: string;
    bgSolid: string;
    stroke: string;
    fill: string;
    pillBorder: string;
  }
> = {
  blue: {
    border: "border-tone-blue",
    bgSoft: "bg-tone-blue/15",
    bgHighlight: "bg-tone-blue/25",
    bgSolid: "bg-tone-blue",
    stroke: "stroke-tone-blue",
    fill: "fill-tone-blue",
    pillBorder: "border-tone-blue/40",
  },
  red: {
    border: "border-tone-red",
    bgSoft: "bg-tone-red/15",
    bgHighlight: "bg-tone-red/25",
    bgSolid: "bg-tone-red",
    stroke: "stroke-tone-red",
    fill: "fill-tone-red",
    pillBorder: "border-tone-red/40",
  },
  green: {
    border: "border-tone-green",
    bgSoft: "bg-tone-green/15",
    bgHighlight: "bg-tone-green/25",
    bgSolid: "bg-tone-green",
    stroke: "stroke-tone-green",
    fill: "fill-tone-green",
    pillBorder: "border-tone-green/40",
  },
  amber: {
    border: "border-tone-amber",
    bgSoft: "bg-tone-amber/15",
    bgHighlight: "bg-tone-amber/25",
    bgSolid: "bg-tone-amber",
    stroke: "stroke-tone-amber",
    fill: "fill-tone-amber",
    pillBorder: "border-tone-amber/40",
  },
  orange: {
    border: "border-tone-orange",
    bgSoft: "bg-tone-orange/15",
    bgHighlight: "bg-tone-orange/25",
    bgSolid: "bg-tone-orange",
    stroke: "stroke-tone-orange",
    fill: "fill-tone-orange",
    pillBorder: "border-tone-orange/40",
  },
  violet: {
    border: "border-tone-violet",
    bgSoft: "bg-tone-violet/15",
    bgHighlight: "bg-tone-violet/25",
    bgSolid: "bg-tone-violet",
    stroke: "stroke-tone-violet",
    fill: "fill-tone-violet",
    pillBorder: "border-tone-violet/40",
  },
  teal: {
    border: "border-tone-teal",
    bgSoft: "bg-tone-teal/15",
    bgHighlight: "bg-tone-teal/25",
    bgSolid: "bg-tone-teal",
    stroke: "stroke-tone-teal",
    fill: "fill-tone-teal",
    pillBorder: "border-tone-teal/40",
  },
  pink: {
    border: "border-tone-pink",
    bgSoft: "bg-tone-pink/15",
    bgHighlight: "bg-tone-pink/25",
    bgSolid: "bg-tone-pink",
    stroke: "stroke-tone-pink",
    fill: "fill-tone-pink",
    pillBorder: "border-tone-pink/40",
  },
};

function toneOf(color?: string) {
  if (color && color in TONE_CLASSES) {
    return TONE_CLASSES[color as ScreenAnnotationColor];
  }
  return TONE_CLASSES.blue;
}

/**
 * Click-through full-viewport Freefall drawing layer supporting `label`, `box`, `highlight`,
 * `circle`, `ellipse`, `line`, `arrow`, numbered `step` badges, and floating `card` callouts.
 *
 * ```tsx
 * <ScreenAnnotationLayer
 *   items={[
 *     { id: 1, kind: "circle", x: 420, y: 260, radius: 28, text: "Mute button" },
 *     { id: 2, kind: "step", x: 180, y: 120, step: 1, text: "Open Settings" },
 *   ]}
 * />
 * ```
 */
export function ScreenAnnotationLayer({ items, className }: ScreenAnnotationLayerProps) {
  const [viewport, setViewport] = React.useState(() => ({
    width: typeof window === "undefined" ? 1440 : window.innerWidth,
    height: typeof window === "undefined" ? 900 : window.innerHeight,
  }));

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const onResize = () =>
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  if (items.length === 0) return null;

  return (
    <div
      data-slot="screen-annotation-layer"
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-0 overflow-hidden select-none",
        className,
      )}
    >
      {items.map((item) => {
        const tone = toneOf(item.color);

        if (item.kind === "box" || item.kind === "highlight" || item.kind === "ellipse") {
          const width = Math.max(item.width ?? 120, 12);
          const height = Math.max(item.height ?? 40, 12);
          const left = clamp(item.x, 2, Math.max(2, viewport.width - width - 2));
          const top = clamp(item.y, 2, Math.max(2, viewport.height - height - 2));
          const labelAbove = top > 36;
          return (
            <div
              key={item.id}
              data-annotation-kind={item.kind}
              className={cn(
                "absolute",
                item.kind === "ellipse" ? "rounded-full border-2" : "rounded-lg",
                item.kind === "highlight"
                  ? cn("border", tone.pillBorder, tone.bgHighlight)
                  : cn("border-2", tone.border, tone.bgSoft),
              )}
              style={{ left, top, width, height }}
            >
              {item.text ? (
                <span
                  className={cn(
                    "absolute left-0 max-w-xs truncate rounded-md border bg-charcoal-workspace/95 px-2 py-0.5 text-caption font-medium text-cream-bright",
                    tone.pillBorder,
                    labelAbove ? "-top-7" : "top-full mt-1.5",
                  )}
                >
                  {item.text}
                </span>
              ) : null}
            </div>
          );
        }

        if (item.kind === "circle") {
          const radius = Math.max(item.radius ?? 28, 10);
          const diameter = radius * 2;
          const left = clamp(item.x - radius, 2, Math.max(2, viewport.width - diameter - 2));
          const top = clamp(item.y - radius, 2, Math.max(2, viewport.height - diameter - 2));
          const labelAbove = top > 36;
          return (
            <div
              key={item.id}
              data-annotation-kind="circle"
              className={cn("absolute rounded-full border-2", tone.border, tone.bgSoft)}
              style={{ left, top, width: diameter, height: diameter }}
            >
              {item.text ? (
                <span
                  className={cn(
                    "absolute left-1/2 max-w-xs -translate-x-1/2 truncate rounded-md border bg-charcoal-workspace/95 px-2 py-0.5 text-caption font-medium text-cream-bright",
                    tone.pillBorder,
                    labelAbove ? "-top-7" : "top-full mt-1.5",
                  )}
                >
                  {item.text}
                </span>
              ) : null}
            </div>
          );
        }

        if (item.kind === "line" || item.kind === "arrow") {
          const toX = item.toX ?? item.x + 80;
          const toY = item.toY ?? item.y + 40;
          const markerId = `misty-annotation-arrow-${item.id}`;
          const midX = clamp((item.x + toX) * 0.5, EDGE_MARGIN, viewport.width - 160);
          const midY = clamp((item.y + toY) * 0.5 - 16, EDGE_MARGIN, viewport.height - 36);
          return (
            <React.Fragment key={item.id}>
              <svg
                data-annotation-kind={item.kind}
                className="absolute inset-0 h-full w-full overflow-visible"
              >
                {item.kind === "arrow" ? (
                  <defs>
                    <marker
                      id={markerId}
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" className={tone.fill} />
                    </marker>
                  </defs>
                ) : null}
                <line
                  x1={item.x}
                  y1={item.y}
                  x2={toX}
                  y2={toY}
                  strokeWidth={3}
                  strokeLinecap="round"
                  markerEnd={item.kind === "arrow" ? `url(#${markerId})` : undefined}
                  className={tone.stroke}
                />
              </svg>
              {item.text ? (
                <span
                  className={cn(
                    "absolute max-w-xs truncate rounded-md border bg-charcoal-workspace/95 px-2 py-0.5 text-caption font-medium text-cream-bright",
                    tone.pillBorder,
                  )}
                  style={{ left: midX, top: midY }}
                >
                  {item.text}
                </span>
              ) : null}
            </React.Fragment>
          );
        }

        if (item.kind === "step") {
          const placeLeft = item.x > viewport.width - 240;
          return (
            <div
              key={item.id}
              data-annotation-kind="step"
              className="absolute flex items-center gap-2"
              style={{
                left: clamp(item.x - 14, EDGE_MARGIN, viewport.width - 40),
                top: clamp(item.y - 14, EDGE_MARGIN, viewport.height - 40),
                flexDirection: placeLeft ? "row-reverse" : "row",
              }}
            >
              <span
                className={cn(
                  "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-cream-bright text-caption font-semibold text-charcoal-workspace",
                  tone.bgSolid,
                )}
              >
                {item.step ?? 1}
              </span>
              {item.text ? (
                <span
                  className={cn(
                    "max-w-56 truncate rounded-md border bg-charcoal-workspace/95 px-2.5 py-1 text-caption font-medium text-cream-bright",
                    tone.pillBorder,
                  )}
                >
                  {item.text}
                </span>
              ) : null}
            </div>
          );
        }

        if (item.kind === "card") {
          const left = clamp(item.x, EDGE_MARGIN, Math.max(EDGE_MARGIN, viewport.width - 320));
          const top = clamp(item.y, EDGE_MARGIN, Math.max(EDGE_MARGIN, viewport.height - 160));
          return (
            <div
              key={item.id}
              data-annotation-kind="card"
              style={{ left, top }}
              className={cn(
                "absolute max-w-xs rounded-xl border bg-charcoal-workspace/95 px-3 py-2.5 text-meta leading-snug whitespace-pre-wrap text-cream backdrop-blur-md",
                tone.pillBorder,
              )}
            >
              {item.text}
            </div>
          );
        }

        // Default: `label` pulsing beacon + callout pill clamped cleanly inside the viewport.
        const placeLeft = item.x > viewport.width - 240;
        const placeAbove = item.y > viewport.height - 72;
        const pillStyle: React.CSSProperties = {
          left: placeLeft ? undefined : 14,
          right: placeLeft ? 14 : undefined,
          top: placeAbove ? undefined : -14,
          bottom: placeAbove ? 14 : undefined,
        };

        return (
          <div
            key={item.id}
            data-annotation-kind="label"
            className="absolute"
            style={{
              left: clamp(item.x, EDGE_MARGIN, viewport.width - EDGE_MARGIN),
              top: clamp(item.y, EDGE_MARGIN, viewport.height - EDGE_MARGIN),
            }}
          >
            <span
              className={cn(
                "absolute -top-3 -left-3 h-6 w-6 rounded-full border motion-safe:animate-ping",
                tone.pillBorder,
                tone.bgSoft,
              )}
            />
            <span
              className={cn(
                "absolute -top-1.5 -left-1.5 h-3 w-3 rounded-full border-2 border-cream-bright",
                tone.bgSolid,
              )}
            />
            {item.text ? (
              <span
                style={pillStyle}
                className={cn(
                  "absolute max-w-64 truncate rounded-md border bg-charcoal-workspace/95 px-2.5 py-1 text-caption font-medium text-cream-bright",
                  tone.pillBorder,
                )}
              >
                {item.text}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
