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
  | "card"
  | "math"
  | "svg";

export type ScreenAnnotationColor =
  | "blue"
  | "red"
  | "green"
  | "amber"
  | "orange"
  | "violet"
  | "teal"
  | "pink";

export interface ScreenAnnotationClipRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ScreenAnnotationGlow {
  active: boolean;
  waiting?: boolean;
}

export interface ScreenAnnotationItem {
  id: number;
  kind: ScreenAnnotationKind;
  displayId?: number;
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
  svg?: string;
  latex?: string;
  clipRect?: ScreenAnnotationClipRect;
  anchorWindowId?: number;
  anchorTier?: number;
  sketchy?: boolean;
  keep?: boolean;
}

export interface UserStrokePoint {
  x: number;
  y: number;
}

export interface UserStroke {
  id: string;
  points: UserStrokePoint[];
  color?: ScreenAnnotationColor | string;
  width?: number;
}

export interface ScreenAnnotationLayerProps {
  /** Active Buddy drawings, labels, highlights, circles, arrows, steps, cards, math, and SVGs. */
  items: readonly ScreenAnnotationItem[];
  /** Optional cross-platform screen-edge active glow (GPU-composited opacity/box-shadow). */
  glow?: ScreenAnnotationGlow;
  /** Optional pure HTML renderer for LaTeX strings (e.g. `katex.renderToString` with `trust: false`). */
  renderMath?: (latex: string) => string;
  /** Interactive User Draw-to-Ask canvas mode (turns screen into live sketch/circle canvas). */
  drawMode?: boolean;
  userStrokes?: readonly UserStroke[];
  onStrokeComplete?: (stroke: UserStroke) => void;
  onUndoStroke?: () => void;
  onClearStrokes?: () => void;
  onSubmitDrawing?: (prompt?: string) => void;
  onExitDrawMode?: () => void;
  /** Custom display name for Buddy. Defaults to "Buddy". */
  buddyName?: string;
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

/** Build a smooth quadratic Bézier curve between two points so arrows never feel rigid. */
function curvedArrowPath(x1: number, y1: number, x2: number, y2: number, sketchy?: boolean): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  // Subtle perpendicular bend proportional to arrow length (capped for short marks).
  const bend = clamp(len * (sketchy ? 0.16 : 0.08), 8, 42);
  const cx = (x1 + x2) * 0.5 - (dy / len) * bend;
  const cy = (y1 + y2) * 0.5 + (dx / len) * bend;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/** Build a smooth SVG path through freehand pointer points using quadratic midpoints. */
function strokePath(points: readonly UserStrokePoint[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 0.5).toFixed(1)} ${(p.y + 0.5).toFixed(1)}`;
  }
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const mx = (points[i].x + points[i + 1].x) * 0.5;
    const my = (points[i].y + points[i + 1].y) * 0.5;
    d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

/**
 * Click-through full-viewport Buddy drawing layer supporting `label`, `box`, `highlight`,
 * `circle`, `ellipse`, `line`, curved `arrow`, numbered `step` badges, floating `card` callouts,
 * `math` (KaTeX equations), sanitized inline `svg`, window `clipRect`, active perimeter glow,
 * and interactive freehand **Draw-to-Ask** mode (`drawMode`).
 */
export function ScreenAnnotationLayer({
  items,
  glow,
  renderMath,
  drawMode = false,
  userStrokes = [],
  onStrokeComplete,
  onUndoStroke,
  onClearStrokes,
  onSubmitDrawing,
  onExitDrawMode,
  buddyName = "Buddy",
  className,
}: ScreenAnnotationLayerProps) {
  const displayName = buddyName.trim() || "Buddy";
  const [viewport, setViewport] = React.useState(() => ({
    width: typeof window === "undefined" ? 1440 : window.innerWidth,
    height: typeof window === "undefined" ? 900 : window.innerHeight,
  }));
  const [liveStroke, setLiveStroke] = React.useState<UserStrokePoint[] | null>(null);
  const [drawPrompt, setDrawPrompt] = React.useState("");

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const onResize = () =>
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  React.useEffect(() => {
    if (!drawMode) {
      setLiveStroke(null);
      setDrawPrompt("");
    }
  }, [drawMode]);

  const handlePointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!drawMode || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setLiveStroke([{ x: event.clientX, y: event.clientY }]);
  };

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!drawMode || !liveStroke) return;
    setLiveStroke((prev) => {
      if (!prev) return null;
      const last = prev[prev.length - 1];
      if (last && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 3) {
        return prev;
      }
      return [...prev, { x: event.clientX, y: event.clientY }];
    });
  };

  const finishStroke = () => {
    if (!liveStroke || liveStroke.length === 0) return;
    onStrokeComplete?.({
      id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      points: liveStroke,
      color: "amber",
      width: 3.5,
    });
    setLiveStroke(null);
  };

  const showGlow = Boolean(glow?.active) || drawMode;
  const hasUserInk = userStrokes.length > 0 || (liveStroke?.length ?? 0) > 0;
  if (items.length === 0 && !showGlow && !hasUserInk && !drawMode) return null;

  return (
    <div
      data-slot="screen-annotation-layer"
      data-draw-mode={drawMode ? "true" : "false"}
      aria-hidden={!drawMode}
      className={cn(
        "fixed inset-0 overflow-hidden select-none",
        drawMode ? "pointer-events-auto" : "pointer-events-none",
        className,
      )}
    >
      {showGlow ? (
        <div
          data-slot="buddy-edge-glow"
          data-waiting={glow?.waiting || drawMode ? "true" : "false"}
          className={cn(
            "pointer-events-none fixed inset-0 transition-opacity duration-200",
            drawMode ? "opacity-75" : glow?.waiting ? "opacity-45 motion-safe:animate-pulse" : "opacity-85 motion-safe:animate-pulse",
          )}
          style={{
            boxShadow:
              glow?.waiting || drawMode
                ? "inset 0 0 28px 3px var(--color-tone-amber)"
                : "inset 0 0 36px 4px var(--color-tone-blue)",
          }}
        />
      ) : null}

      {/* Freehand user-drawn canvas overlay (transparent over screen when drawMode is ON) */}
      {drawMode || hasUserInk ? (
        <svg
          data-slot="buddy-user-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          className={cn(
            "fixed inset-0 h-full w-full touch-none",
            drawMode ? "pointer-events-auto cursor-crosshair bg-charcoal-workspace/15" : "pointer-events-none",
          )}
        >
          {userStrokes.map((stroke) => (
            <path
              key={stroke.id}
              d={strokePath(stroke.points)}
              fill="none"
              strokeWidth={stroke.width ?? 3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              className={toneOf(stroke.color ?? "amber").stroke}
              style={{ filter: "drop-shadow(0 0 6px rgba(245, 158, 11, 0.55))" }}
            />
          ))}
          {liveStroke ? (
            <path
              d={strokePath(liveStroke)}
              fill="none"
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stroke-tone-amber"
              style={{ filter: "drop-shadow(0 0 6px rgba(245, 158, 11, 0.65))" }}
            />
          ) : null}
        </svg>
      ) : null}

      {/* Compact floating Draw-to-Ask toolbar (only shown while actively drawing) */}
      {drawMode ? (
        <form
          data-slot="buddy-draw-toolbar"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitDrawing?.(drawPrompt.trim() || undefined);
          }}
          className="pointer-events-auto fixed bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-tone-amber/50 bg-charcoal-workspace/95 px-3 py-2 text-cream-bright popup-edge backdrop-blur-xl"
        >
          <span className="h-2 w-2 rounded-full bg-tone-amber motion-safe:animate-pulse" />
          <input
            type="text"
            value={drawPrompt}
            onChange={(e) => setDrawPrompt(e.target.value)}
            placeholder={`Circle anything & ask ${displayName}…`}
            aria-label="Ask about circled area"
            className="w-52 bg-transparent text-caption text-cream-bright placeholder:text-muted focus:outline-none"
          />
          {onUndoStroke ? (
            <button
              type="button"
              disabled={userStrokes.length === 0}
              onClick={onUndoStroke}
              className="rounded-lg border border-hairline px-2 py-1 text-caption text-cream hover:bg-hover-wash disabled:opacity-40"
            >
              Undo
            </button>
          ) : null}
          {onClearStrokes ? (
            <button
              type="button"
              disabled={userStrokes.length === 0}
              onClick={onClearStrokes}
              className="rounded-lg border border-hairline px-2 py-1 text-caption text-cream hover:bg-hover-wash disabled:opacity-40"
            >
              Clear
            </button>
          ) : null}
          {onSubmitDrawing ? (
            <button
              type="submit"
              className="rounded-lg bg-tone-amber px-2.5 py-1 text-caption font-semibold text-charcoal-workspace hover:opacity-90"
            >
              Ask {displayName}
            </button>
          ) : null}
          {onExitDrawMode ? (
            <button
              type="button"
              onClick={onExitDrawMode}
              className="rounded-lg px-2 py-1 text-caption text-muted hover:text-cream-bright"
            >
              Esc
            </button>
          ) : null}
        </form>
      ) : null}

      {items.map((item) => {
        const tone = toneOf(item.color);
        const clipStyle: React.CSSProperties | undefined = item.clipRect
          ? {
              clipPath: `inset(${Math.max(0, item.clipRect.y)}px ${Math.max(
                0,
                viewport.width - (item.clipRect.x + item.clipRect.width),
              )}px ${Math.max(
                0,
                viewport.height - (item.clipRect.y + item.clipRect.height),
              )}px ${Math.max(0, item.clipRect.x)}px)`,
            }
          : undefined;

        const wrap = (node: React.ReactNode) => (
          <div key={item.id} className="pointer-events-none fixed inset-0" style={clipStyle}>
            {node}
          </div>
        );

        if (item.kind === "math") {
          const left = clamp(item.x, EDGE_MARGIN, Math.max(EDGE_MARGIN, viewport.width - 360));
          const top = clamp(item.y, EDGE_MARGIN, Math.max(EDGE_MARGIN, viewport.height - 140));
          const expr = item.latex ?? item.text ?? "";
          const html = renderMath && expr ? renderMath(expr) : null;
          return wrap(
            <div
              data-annotation-kind="math"
              style={{ left, top }}
              className={cn(
                "absolute max-w-md rounded-xl border bg-charcoal-workspace/95 px-4 py-3 text-cream-bright popup-edge backdrop-blur-md transition-opacity duration-200",
                tone.pillBorder,
              )}
            >
              {item.text && item.latex ? (
                <div className="mb-1 text-caption font-medium text-muted">{item.text}</div>
              ) : null}
              {html ? (
                <div
                  className="text-body leading-snug"
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              ) : (
                <code className="font-mono text-meta">{expr}</code>
              )}
            </div>,
          );
        }

        if (item.kind === "svg" && item.svg) {
          const width = Math.max(item.width ?? 280, 32);
          const height = Math.max(item.height ?? 180, 32);
          const left = clamp(item.x, EDGE_MARGIN, Math.max(EDGE_MARGIN, viewport.width - width - EDGE_MARGIN));
          const top = clamp(item.y, EDGE_MARGIN, Math.max(EDGE_MARGIN, viewport.height - height - EDGE_MARGIN));
          return wrap(
            <div
              data-annotation-kind="svg"
              style={{ left, top, width, height }}
              className={cn(
                "absolute rounded-xl border bg-charcoal-workspace/90 p-2 popup-edge backdrop-blur-sm transition-opacity duration-200",
                tone.pillBorder,
              )}
            >
              <div
                className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: item.svg }}
              />
              {item.text ? (
                <span
                  className={cn(
                    "absolute left-0 max-w-xs truncate rounded-md border bg-charcoal-workspace/95 px-2 py-0.5 text-caption font-medium text-cream-bright",
                    tone.pillBorder,
                    top > 36 ? "-top-7" : "top-full mt-1.5",
                  )}
                >
                  {item.text}
                </span>
              ) : null}
            </div>,
          );
        }

        if (item.kind === "box" || item.kind === "highlight" || item.kind === "ellipse") {
          const width = Math.max(item.width ?? 120, 12);
          const height = Math.max(item.height ?? 40, 12);
          const left = clamp(item.x, 2, Math.max(2, viewport.width - width - 2));
          const top = clamp(item.y, 2, Math.max(2, viewport.height - height - 2));
          const labelAbove = top > 36;
          return wrap(
            <div
              data-annotation-kind={item.kind}
              className={cn(
                "absolute transition-transform duration-150",
                item.kind === "ellipse" ? "rounded-full border-2" : "rounded-lg",
                item.sketchy ? "border-dashed" : "border-solid",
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
            </div>,
          );
        }

        if (item.kind === "circle") {
          const radius = Math.max(item.radius ?? 28, 10);
          const diameter = radius * 2;
          const left = clamp(item.x - radius, 2, Math.max(2, viewport.width - diameter - 2));
          const top = clamp(item.y - radius, 2, Math.max(2, viewport.height - diameter - 2));
          const labelAbove = top > 36;
          return wrap(
            <div
              data-annotation-kind="circle"
              className={cn(
                "absolute rounded-full border-2 transition-transform duration-150",
                item.sketchy ? "border-dashed" : "border-solid",
                tone.border,
                tone.bgSoft,
              )}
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
            </div>,
          );
        }

        if (item.kind === "line" || item.kind === "arrow") {
          const toX = item.toX ?? item.x + 80;
          const toY = item.toY ?? item.y + 40;
          const markerId = `misty-annotation-arrow-${item.id}`;
          const midX = clamp((item.x + toX) * 0.5, EDGE_MARGIN, viewport.width - 160);
          const midY = clamp((item.y + toY) * 0.5 - 20, EDGE_MARGIN, viewport.height - 36);
          const d =
            item.kind === "arrow"
              ? curvedArrowPath(item.x, item.y, toX, toY, item.sketchy)
              : `M ${item.x.toFixed(1)} ${item.y.toFixed(1)} L ${toX.toFixed(1)} ${toY.toFixed(1)}`;
          return wrap(
            <>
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
                <path
                  d={d}
                  fill="none"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeDasharray={item.sketchy ? "8 5" : undefined}
                  markerEnd={item.kind === "arrow" ? `url(#${markerId})` : undefined}
                  className={cn(tone.stroke, "transition-opacity duration-200")}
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
            </>,
          );
        }

        if (item.kind === "step") {
          const placeLeft = item.x > viewport.width - 240;
          return wrap(
            <div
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
            </div>,
          );
        }

        if (item.kind === "card") {
          const left = clamp(item.x, EDGE_MARGIN, Math.max(EDGE_MARGIN, viewport.width - 320));
          const top = clamp(item.y, EDGE_MARGIN, Math.max(EDGE_MARGIN, viewport.height - 160));
          return wrap(
            <div
              data-annotation-kind="card"
              style={{ left, top }}
              className={cn(
                "absolute max-w-xs rounded-xl border bg-charcoal-workspace/95 px-3 py-2.5 text-meta leading-snug whitespace-pre-wrap text-cream backdrop-blur-md",
                tone.pillBorder,
              )}
            >
              {item.text}
            </div>,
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

        return wrap(
          <div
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
          </div>,
        );
      })}
    </div>
  );
}
