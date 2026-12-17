import { Check, Pause, ShieldAlert } from "lucide-react";
import * as React from "react";

import { cn } from "../class_names";

export type CompanionMood =
  | "idle"
  | "listening"
  | "thinking"
  | "working"
  | "paused"
  | "error"
  | "done";

export interface CompanionCursorProps {
  /** One of Freefall's seven companion states. */
  mood: CompanionMood;
  /** Optional short action caption beside the pointer (e.g. "Dry-run: would click"). */
  caption?: string | null;
  className?: string;
}

const MOOD_STYLE: Record<
  CompanionMood,
  { halo: string; pointerFill: string; pillBorder: string; pulse: boolean }
> = {
  idle: {
    halo: "border-tone-violet/45 bg-tone-violet/15",
    pointerFill: "fill-tone-violet",
    pillBorder: "border-charcoal-border-strong",
    pulse: false,
  },
  listening: {
    halo: "border-tone-blue/60 bg-tone-blue/20",
    pointerFill: "fill-tone-blue",
    pillBorder: "border-tone-blue/50",
    pulse: true,
  },
  thinking: {
    halo: "border-tone-violet/65 bg-tone-violet/25",
    pointerFill: "fill-tone-violet",
    pillBorder: "border-tone-violet/50",
    pulse: true,
  },
  working: {
    halo: "border-tone-blue/70 bg-tone-blue/25",
    pointerFill: "fill-tone-blue",
    pillBorder: "border-tone-blue/50",
    pulse: true,
  },
  paused: {
    halo: "border-tone-amber/70 bg-tone-amber/20",
    pointerFill: "fill-tone-amber",
    pillBorder: "border-tone-amber/50",
    pulse: false,
  },
  error: {
    halo: "border-tone-red/75 bg-tone-red/20",
    pointerFill: "fill-tone-red",
    pillBorder: "border-tone-red/50",
    pulse: false,
  },
  done: {
    halo: "border-tone-green/70 bg-tone-green/20",
    pointerFill: "fill-tone-green",
    pillBorder: "border-tone-green/50",
    pulse: false,
  },
};

/**
 * Freefall's 7-state animated desktop companion cursor: `idle`, `listening` (voice rings),
 * `thinking` (shimmer), `working` (active glide), `paused` (amber still), `error` (red), and
 * `done` (green landed check).
 *
 * ```tsx
 * <CompanionCursor mood="working" caption="Clicking Search…" />
 * ```
 */
export function CompanionCursor({ mood, caption, className }: CompanionCursorProps) {
  const style = MOOD_STYLE[mood] ?? MOOD_STYLE.idle;

  return (
    <div
      data-slot="companion-cursor"
      data-mood={mood}
      aria-hidden="true"
      className={cn("pointer-events-none relative flex h-full w-full items-start select-none", className)}
    >
      <div className="relative h-14 w-14 shrink-0">
        <span
          className={cn(
            "absolute top-2 left-2 h-10 w-10 rounded-full border-2",
            style.halo,
            style.pulse && "motion-safe:animate-pulse",
          )}
        />
        {mood === "listening" ? (
          <span className="absolute top-1 left-1 h-12 w-12 rounded-full border border-tone-blue/40 motion-safe:animate-ping" />
        ) : null}
        <svg
          className="absolute top-4 left-5 drop-shadow-sm"
          width="22"
          height="26"
          viewBox="0 0 22 26"
        >
          <path
            d="M2 1 L2 21 L7.2 16.8 L10.4 24 L13.4 22.4 L10.2 15.2 L17 15 Z"
            className={cn(style.pointerFill, "stroke-cream-bright")}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
        {mood === "done" ? (
          <span className="absolute right-1 bottom-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-tone-green text-charcoal-workspace">
            <Check className="size-3" />
          </span>
        ) : mood === "paused" ? (
          <span className="absolute right-1 bottom-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-tone-amber text-charcoal-workspace">
            <Pause className="size-2.5" />
          </span>
        ) : mood === "error" ? (
          <span className="absolute right-1 bottom-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-tone-red text-charcoal-workspace">
            <ShieldAlert className="size-3" />
          </span>
        ) : null}
      </div>

      {caption ? (
        <span
          className={cn(
            "mt-3 -ml-1 max-w-44 truncate rounded-md border bg-charcoal-workspace/95 px-2 py-0.5 text-caption font-medium text-cream-bright backdrop-blur-md",
            style.pillBorder,
          )}
        >
          {caption}
        </span>
      ) : null}
    </div>
  );
}
