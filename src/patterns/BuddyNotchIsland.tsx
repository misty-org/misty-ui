import {
  ArrowUp,
  Check,
  Eraser,
  Mic,
  MicOff,
  PenLine,
  Sparkles,
  Square,
  Volume2,
  X,
} from "lucide-react";
import * as React from "react";

import { cn } from "../class_names";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Badge } from "../display/Badge";
import { Text } from "../display/Text";
import { Spinner } from "../feedback/Spinner";
import type { CompanionMood } from "../overlays/CompanionCursor";
import {
  BuddyConfirmationPill,
  type BuddyConfirmationRequest,
} from "../overlays/BuddyConfirmationPill";
import type { BuddyMode } from "./BuddyBar";

export interface BuddyProactiveCardItem {
  id: string;
  title: string;
  source: string;
  accountLabel?: string | null;
  summary: string;
  planSteps: string[];
  prompt: string;
}

export interface BuddyCaptionState {
  speaking: boolean;
  text: string;
  sentenceIndex?: number;
  sentenceTotal?: number;
}

export interface BuddyNotchIslandProps {
  hasNotch?: boolean;
  safeTop?: number;
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: (prompt: string) => void;
  busy: boolean;
  listening: boolean;
  dictating?: boolean;
  status?: string;
  answer?: string;
  error?: string;
  caption?: BuddyCaptionState | null;
  companionMood?: CompanionMood;
  mode: BuddyMode;
  onModeChange: (mode: BuddyMode) => void;
  pendingConfirmation?: BuddyConfirmationRequest | null;
  onConfirmAction?: (id: string) => void;
  onCancelAction?: (id: string) => void;
  proactiveCards?: readonly BuddyProactiveCardItem[];
  onConfirmProactive?: (id: string) => void;
  onDismissProactive?: (id: string) => void;
  onVoiceToggle: () => void;
  onStop: () => void;
  drawMode?: boolean;
  onToggleDrawMode?: () => void;
  onClearAnnotations: () => void;
  onDismissResponse?: () => void;
  onHide: () => void;
  shortcutLabel?: string;
  /** Custom display name for Buddy. Defaults to "Buddy". */
  buddyName?: string;
  className?: string;
}

const MODE_LABELS: Record<BuddyMode, string> = {
  background: "Background",
  guide: "Guide",
  dry_run: "Dry-run",
  drive: "Drive",
};

const MOOD_DOT: Record<CompanionMood, string> = {
  idle: "bg-tone-blue/60",
  listening: "bg-tone-green motion-safe:animate-pulse",
  thinking: "bg-tone-violet motion-safe:animate-pulse",
  working: "bg-tone-blue motion-safe:animate-pulse",
  paused: "bg-tone-amber",
  error: "bg-tone-red",
  done: "bg-tone-green",
};

/**
 * Unified Buddy Notch / Top-Center Island shell (`@misty/ui`).
 * Hugs the MacBook camera housing when `hasNotch` is true and falls back cleanly to a
 * top-center pill on Windows and non-notch displays. Hosts live voice captions, proactive
 * yellow notepad plan cards with explicit **`Confirm`**, and quick mode/input controls.
 */
export function BuddyNotchIsland({
  hasNotch = false,
  safeTop = 0,
  value,
  onValueChange,
  onSubmit,
  busy,
  listening,
  dictating = false,
  status,
  answer,
  error,
  caption,
  companionMood = "idle",
  mode,
  onModeChange,
  pendingConfirmation,
  onConfirmAction,
  onCancelAction,
  proactiveCards = [],
  onConfirmProactive,
  onDismissProactive,
  onVoiceToggle,
  onStop,
  drawMode = false,
  onToggleDrawMode,
  onClearAnnotations,
  onDismissResponse,
  onHide,
  shortcutLabel = "Ctrl+Option",
  buddyName = "Buddy",
  className,
}: BuddyNotchIslandProps) {
  const displayName = buddyName.trim() || "Buddy";
  const [hoveredCardId, setHoveredCardId] = React.useState<string | null>(null);
  const hasText = value.trim().length > 0;
  const activeCard =
    proactiveCards.find((c) => c.id === hoveredCardId) ?? proactiveCards[0] ?? null;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      if (busy || listening) onStop();
      else onVoiceToggle();
      return;
    }
    onSubmit(trimmed);
  };

  return (
    <div
      data-slot="buddy-notch-island"
      data-notch={hasNotch ? "true" : "false"}
      data-mode={mode}
      data-mood={companionMood}
      className={cn(
        "flex w-full flex-col items-center gap-2 px-2 pb-2 select-none",
        className,
      )}
    >
      {/* Main Notch / Top-Center Pill */}
      <div
        className={cn(
          "w-full border border-hairline bg-charcoal-workspace/95 text-cream-bright shadow-xl backdrop-blur-xl",
          hasNotch ? "rounded-b-2xl border-t-0" : "rounded-2xl",
        )}
        style={hasNotch && safeTop > 0 ? { paddingTop: Math.max(8, safeTop - 4) } : undefined}
      >
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 px-3 py-2"
        >
          <span
            className={cn(
              "h-2.5 w-2.5 shrink-0 rounded-full transition-colors duration-150",
              dictating ? "bg-tone-amber motion-safe:animate-pulse" : MOOD_DOT[companionMood],
            )}
          />

          <input
            type="text"
            value={value}
            onChange={(e) => onValueChange(e.target.value)}
            placeholder={
              dictating
                ? "Dictating into active app…"
                : listening
                  ? "Listening… release to send"
                  : `Ask ${displayName} (${shortcutLabel})…`
            }
            aria-label={`Ask ${displayName}`}
            className="min-w-0 flex-1 bg-transparent text-meta text-cream-bright placeholder:text-muted focus:outline-none"
          />

          {busy ? <Spinner className="h-3.5 w-3.5 shrink-0 text-tone-blue" /> : null}

          <button
            type="button"
            onClick={() => {
              const order: BuddyMode[] = ["background", "guide", "dry_run", "drive"];
              const next = order[(order.indexOf(mode) + 1) % order.length];
              onModeChange(next);
            }}
            title={`Switch ${displayName} mode`}
            className="shrink-0 rounded-md border border-hairline bg-hover-wash px-1.5 py-0.5 text-caption font-medium text-cream hover:bg-selected-wash"
          >
            {MODE_LABELS[mode]}
          </button>

          <IconButton
            type="button"
            label={listening ? "Stop listening" : "Voice"}
            onClick={onVoiceToggle}
            aria-pressed={listening}
          >
            {listening ? <MicOff className="h-3.5 w-3.5 text-tone-green" /> : <Mic className="h-3.5 w-3.5" />}
          </IconButton>

          {busy || listening ? (
            <IconButton type="button" label="Stop" onClick={onStop}>
              <Square className="h-3 w-3 text-tone-red" />
            </IconButton>
          ) : (
            <IconButton type="submit" label={hasText ? "Send" : "Talk"}>
              <ArrowUp className="h-3.5 w-3.5" />
            </IconButton>
          )}

          {onToggleDrawMode ? (
            <IconButton
              type="button"
              label={drawMode ? "Exit draw mode" : "Draw on screen"}
              aria-pressed={drawMode}
              onClick={onToggleDrawMode}
            >
              <PenLine className={cn("h-3.5 w-3.5", drawMode ? "text-tone-amber" : "")} />
            </IconButton>
          ) : null}

          <IconButton type="button" label="Clear drawings" onClick={onClearAnnotations}>
            <Eraser className="h-3.5 w-3.5" />
          </IconButton>

          <IconButton type="button" label={`Hide ${displayName}`} onClick={onHide}>
            <X className="h-3.5 w-3.5" />
          </IconButton>
        </form>

        {/* Live captions pill (ON by default while speaking) */}
        {caption?.speaking && caption.text ? (
          <div
            data-slot="buddy-live-caption"
            className="flex items-start gap-2 border-t border-hairline/70 px-3 py-1.5 text-caption text-cream"
          >
            <Volume2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-tone-blue" />
            <span className="min-w-0 flex-1 leading-snug">{caption.text}</span>
          </div>
        ) : null}

        {/* Response / status / error card */}
        {error || answer || (status && !listening && !caption?.speaking) ? (
          <div className="flex items-start justify-between gap-2 border-t border-hairline/70 px-3 py-2">
            <Text
              bare
              size="caption"
              className={cn(
                "min-w-0 flex-1 leading-snug whitespace-pre-wrap",
                error ? "text-tone-red" : "text-cream",
              )}
            >
              {error || answer || status}
            </Text>
            {onDismissResponse && (error || answer) ? (
              <button
                type="button"
                onClick={onDismissResponse}
                className="shrink-0 text-caption text-muted hover:text-cream-bright"
              >
                Dismiss
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Inline safety confirmation pill */}
        {pendingConfirmation && onConfirmAction && onCancelAction ? (
          <div className="border-t border-hairline/70 p-2">
            <BuddyConfirmationPill
              request={pendingConfirmation}
              onConfirm={onConfirmAction}
              onCancel={onCancelAction}
            />
          </div>
        ) : null}
      </div>

      {/* Hanging Proactive Suggestions Chips + Yellow Notepad Plan Card */}
      {proactiveCards.length > 0 ? (
        <div
          data-slot="buddy-proactive-tray"
          className="flex w-full flex-col items-center gap-1.5"
        >
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {proactiveCards.slice(0, 3).map((card) => (
              <button
                key={card.id}
                type="button"
                onMouseEnter={() => setHoveredCardId(card.id)}
                onClick={() => setHoveredCardId(card.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-caption font-medium shadow-md backdrop-blur-md transition-colors duration-150",
                  activeCard?.id === card.id
                    ? "border-tone-amber/70 bg-tone-amber/20 text-cream-bright"
                    : "border-hairline bg-charcoal-workspace/90 text-cream hover:border-tone-amber/50",
                )}
              >
                <Sparkles className="h-3 w-3 text-tone-amber" />
                <span className="max-w-44 truncate">{card.title}</span>
                {card.accountLabel ? (
                  <Badge tone="amber">{card.accountLabel}</Badge>
                ) : null}
              </button>
            ))}
          </div>

          {activeCard ? (
            <div
              data-slot="buddy-notepad-card"
              className="w-full max-w-md rounded-xl border border-tone-amber/50 bg-tone-amber/15 p-3 text-cream-bright shadow-xl backdrop-blur-xl"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-meta font-semibold text-cream-bright">
                    {activeCard.title}
                  </div>
                  <div className="text-caption text-cream/80">{activeCard.summary}</div>
                </div>
                {onDismissProactive ? (
                  <IconButton
                    type="button"
                    label="Dismiss suggestion"
                    onClick={() => onDismissProactive(activeCard.id)}
                  >
                    <X className="h-3.5 w-3.5" />
                  </IconButton>
                ) : null}
              </div>

              {activeCard.planSteps.length > 0 ? (
                <ul className="mt-2 space-y-1 border-t border-tone-amber/25 pt-2 text-caption text-cream/90">
                  {activeCard.planSteps.map((step, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="font-mono text-tone-amber">{i + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              {onConfirmProactive ? (
                <div className="mt-2.5 flex justify-end gap-2">
                  {onDismissProactive ? (
                    <Button
                      variant="quiet"
                      size="sm"
                      onClick={() => onDismissProactive(activeCard.id)}
                    >
                      Skip
                    </Button>
                  ) : null}
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onConfirmProactive(activeCard.id)}
                  >
                    <Check className="mr-1 h-3.5 w-3.5" />
                    Confirm
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
