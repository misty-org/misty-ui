import {
  ArrowUp,
  Clock,
  Eraser,
  GripVertical,
  Lock,
  Mic,
  MicOff,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import * as React from "react";

import { cn } from "../class_names";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { OptionSelect } from "../controls/OptionSelect";
import { Switch } from "../controls/Switch";
import { Badge } from "../display/Badge";
import { Text } from "../display/Text";
import { Spinner } from "../feedback/Spinner";
import { Mark } from "../icons/Mark";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import type { CompanionMood } from "../overlays/CompanionCursor";
import {
  FreefallConfirmationPill,
  type FreefallConfirmationRequest,
} from "../overlays/FreefallConfirmationPill";

export interface CopilotEngineChoice {
  id: string;
  name: string;
  installed: boolean;
}

export type FreefallMode = "background" | "drive" | "dry_run" | "guide";

export interface CopilotTurnTimings {
  vadPauseMs: number;
  transcribeMs: number;
  captureMs: number;
  startOfActionMs?: number | null;
  completedActionMs?: number | null;
  totalMs?: number | null;
}

export interface SixClocksMetrics {
  observationMs: number;
  transportMs: number;
  inferenceMs: number;
  dispatchMs: number;
  appResponseMs: number;
  feedbackMs: number;
  startOfActionMs?: number | null;
  completedActionMs?: number | null;
  totalMs?: number | null;
}

export interface DesktopCopilotBarProps {
  /** Current draft prompt text. */
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: (prompt: string) => void;
  /** Live execution state. */
  busy: boolean;
  listening: boolean;
  status?: string;
  answer?: string;
  error?: string;
  companionMood?: CompanionMood;
  /** Route & timing metadata for the last completed turn ("local" or "engine"). */
  lastRoute?: "local" | "engine" | string | null;
  lastLatencyMs?: number | null;
  timings?: CopilotTurnTimings | null;
  lastClocks?: SixClocksMetrics | null;
  /** Active Freefall confirmation countdown request, if paused on a risky action. */
  pendingConfirmation?: FreefallConfirmationRequest | null;
  onConfirmAction?: (id: string) => void;
  onCancelAction?: (id: string) => void;
  /** Local CLI engine selection and Freefall's four modes. */
  engineId: string;
  engines: readonly CopilotEngineChoice[];
  mode: FreefallMode;
  driveConsent?: boolean;
  privateMode?: boolean;
  speakReplies?: boolean;
  onEngineChange: (engineId: string) => void;
  onModeChange: (mode: FreefallMode) => void;
  onPrivateModeChange?: (enabled: boolean) => void;
  onSpeakRepliesChange?: (enabled: boolean) => void;
  /** Voice and screen controls. */
  voiceAvailable?: boolean;
  onVoiceToggle: () => void;
  onStop: () => void;
  onClearAnnotations: () => void;
  onDismissResponse?: () => void;
  onHide: () => void;
  /** Optional native window drag handler bound to the bar's grip handle. */
  onDragHandleMouseDown?: (event: React.MouseEvent<HTMLDivElement>) => void;
  /** Optional missing macOS permission callouts. */
  missingScreenRecording?: boolean;
  missingAccessibility?: boolean;
  onOpenPermissionSettings?: (kind: "screenRecording" | "accessibility") => void;
  /** Optional guided drag-to-Settings onboarding trigger. */
  onOpenSetup?: () => void;
  className?: string;
}

const MODE_META: Record<
  FreefallMode,
  { label: string; short: string; tone: "blue" | "amber" | "teal" | "violet" }
> = {
  background: { label: "Background", short: "Background", tone: "blue" },
  drive: { label: "Drive", short: "Drive", tone: "amber" },
  dry_run: { label: "Dry-run", short: "Dry-run", tone: "teal" },
  guide: { label: "Guide", short: "Guide", tone: "violet" },
};

function formatLatency(ms?: number | null): string | null {
  if (typeof ms !== "number" || !Number.isFinite(ms)) return null;
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

/**
 * Floating always-on-top Freefall desktop command bar for voice and text screen control.
 * Supports Freefall's four modes (`Background`, `Drive`, `Dry-run`, `Guide`), inline confirmation
 * countdown pill, Six Clocks latency breakdown, Private mode, and on-device spoken replies.
 *
 * ```tsx
 * <DesktopCopilotBar
 *   value={prompt}
 *   onValueChange={setPrompt}
 *   onSubmit={run}
 *   busy={false}
 *   listening={false}
 *   engineId="codex"
 *   engines={[{ id: "codex", name: "Codex", installed: true }]}
 *   mode="background"
 *   onEngineChange={setEngine}
 *   onModeChange={setMode}
 *   onVoiceToggle={toggleVoice}
 *   onStop={stop}
 *   onClearAnnotations={clear}
 *   onHide={hide}
 * />
 * ```
 */
export function DesktopCopilotBar({
  value,
  onValueChange,
  onSubmit,
  busy,
  listening,
  status,
  answer,
  error,
  companionMood = "idle",
  lastRoute,
  lastLatencyMs,
  timings,
  lastClocks,
  pendingConfirmation,
  onConfirmAction,
  onCancelAction,
  engineId,
  engines,
  mode,
  driveConsent = false,
  privateMode = false,
  speakReplies = false,
  onEngineChange,
  onModeChange,
  onPrivateModeChange,
  onSpeakRepliesChange,
  voiceAvailable = true,
  onVoiceToggle,
  onStop,
  onClearAnnotations,
  onDismissResponse,
  onHide,
  onDragHandleMouseDown,
  missingScreenRecording = false,
  missingAccessibility = false,
  onOpenPermissionSettings,
  onOpenSetup,
  className,
}: DesktopCopilotBarProps) {
  const [showConfig, setShowConfig] = React.useState(false);
  const [showClocks, setShowClocks] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const hasText = value.trim().length > 0;
  const activeEngine = engines.find((e) => e.id === engineId);
  const modeMeta = MODE_META[mode] ?? MODE_META.background;
  const latencyLabel = formatLatency(lastLatencyMs);
  const actionStartLabel = formatLatency(timings?.startOfActionMs ?? lastClocks?.startOfActionMs);
  const actionDoneLabel = formatLatency(
    timings?.completedActionMs ?? lastClocks?.completedActionMs,
  );
  const hasPermissionsBanner = missingScreenRecording || missingAccessibility;
  const hasResponseCard = Boolean(error || answer || (status && !listening));

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      if (busy || listening) {
        onStop();
      } else {
        onVoiceToggle();
      }
      return;
    }
    onSubmit(trimmed);
  };

  return (
    <div
      data-slot="desktop-copilot-bar"
      data-mode={mode}
      data-mood={companionMood}
      className={cn("flex w-full flex-col gap-2 p-2 select-none", className)}
    >
      {hasPermissionsBanner && (onOpenPermissionSettings || onOpenSetup) ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-tone-amber/30 bg-charcoal-workspace/95 px-3 py-2 shadow-lg backdrop-blur-md">
          <Text bare size="caption" tone="muted" className="min-w-0 truncate">
            Allow macOS permissions to see and control your screen.
          </Text>
          <div className="flex shrink-0 items-center gap-1.5">
            {onOpenSetup ? (
              <Button variant="primary" size="sm" onClick={onOpenSetup}>
                Set up
              </Button>
            ) : null}
            {!onOpenSetup && missingScreenRecording && onOpenPermissionSettings ? (
              <Button
                variant="secondary"
                onClick={() => onOpenPermissionSettings("screenRecording")}
              >
                Screen Recording
              </Button>
            ) : null}
            {!onOpenSetup && missingAccessibility && onOpenPermissionSettings ? (
              <Button
                variant="secondary"
                onClick={() => onOpenPermissionSettings("accessibility")}
              >
                Accessibility
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {pendingConfirmation && onConfirmAction && onCancelAction ? (
        <FreefallConfirmationPill
          request={pendingConfirmation}
          onConfirm={onConfirmAction}
          onCancel={onCancelAction}
        />
      ) : null}

      {showConfig ? (
        <div className="flex flex-col gap-2 rounded-xl border border-charcoal-border-strong bg-charcoal-workspace/95 px-3 py-2.5 shadow-lg backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <OptionSelect
                aria-label="Buddy mode"
                className="w-36"
                value={mode}
                onValueChange={(next) => onModeChange(next as FreefallMode)}
                options={[
                  { value: "background", label: "Background" },
                  { value: "dry_run", label: "Dry-run" },
                  { value: "guide", label: "Guide" },
                  {
                    value: "drive",
                    label: driveConsent ? "Drive" : "Drive (locked)",
                    disabled: !driveConsent,
                    reason: driveConsent
                      ? undefined
                      : "Enable Allow Drive mode in Settings → Agents → Buddy first.",
                  },
                ]}
              />
              <OptionSelect
                aria-label="Local CLI engine"
                className="w-36"
                value={engineId}
                onValueChange={onEngineChange}
                options={engines.map((engine) => ({
                  value: engine.id,
                  icon: <Mark of={`engine:${engine.id}`} label={engine.name} aria-hidden />,
                  label: engine.installed ? engine.name : `${engine.name} (not installed)`,
                  disabled: !engine.installed,
                  reason: engine.installed ? undefined : `Install ${engine.name} CLI to use it here.`,
                }))}
              />
            </div>
            <Button variant="quiet" icon={Eraser} onClick={onClearAnnotations}>
              Clear ink
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-charcoal-border pt-2">
            {onPrivateModeChange ? (
              <label className="inline-flex cursor-pointer items-center gap-2 text-caption text-cream-muted">
                <Lock className="size-3.5" aria-hidden />
                <span>Private mode</span>
                <Switch
                  aria-label="Private mode"
                  checked={privateMode}
                  onCheckedChange={onPrivateModeChange}
                />
              </label>
            ) : null}
            {onSpeakRepliesChange ? (
              <label className="inline-flex cursor-pointer items-center gap-2 text-caption text-cream-muted">
                {speakReplies ? (
                  <Volume2 className="size-3.5" aria-hidden />
                ) : (
                  <VolumeX className="size-3.5" aria-hidden />
                )}
                <span>Speak replies</span>
                <Switch
                  aria-label="Speak replies"
                  checked={speakReplies}
                  onCheckedChange={onSpeakRepliesChange}
                />
              </label>
            ) : null}
          </div>
        </div>
      ) : null}

      {showClocks && lastClocks ? (
        <div
          data-slot="six-clocks-drawer"
          className="grid grid-cols-3 gap-2 rounded-xl border border-charcoal-border-strong bg-charcoal-workspace/95 px-3 py-2 shadow-lg backdrop-blur-md"
        >
          {[
            ["Observation", lastClocks.observationMs],
            ["Transport", lastClocks.transportMs],
            ["Inference", lastClocks.inferenceMs],
            ["Dispatch", lastClocks.dispatchMs],
            ["App response", lastClocks.appResponseMs],
            ["Feedback", lastClocks.feedbackMs],
          ].map(([label, ms]) => (
            <div key={String(label)} className="flex flex-col">
              <Text bare size="micro" tone="muted">
                {label}
              </Text>
              <Text bare size="caption" className="font-mono text-cream-bright">
                {formatLatency(Number(ms)) ?? "0 ms"}
              </Text>
            </div>
          ))}
        </div>
      ) : null}

      {hasResponseCard ? (
        <div className="flex flex-col gap-1.5 rounded-xl border border-charcoal-border-strong bg-charcoal-workspace/95 px-3 py-2.5 shadow-lg backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              {busy ? <Spinner size="sm" /> : null}
              <OverflowFadeText className="text-caption font-medium text-cream-muted">
                {error ? "Could not finish" : status || activeEngine?.name || "Buddy"}
              </OverflowFadeText>
              {lastRoute && latencyLabel && !busy && !error ? (
                <button
                  type="button"
                  onClick={() => setShowClocks((open) => !open)}
                  title="Toggle Six Clocks breakdown"
                  className="cursor-pointer rounded-sm focus:outline-none"
                >
                  <Badge tone={lastRoute === "local" ? "green" : "blue"}>
                    <Clock className="size-3" aria-hidden />
                    {lastRoute === "local"
                      ? `Instant · ${latencyLabel}`
                      : actionStartLabel && actionDoneLabel
                        ? `${activeEngine?.name ?? "Engine"} · start ${actionStartLabel} → done ${actionDoneLabel}`
                        : `${activeEngine?.name ?? "Engine"} · ${latencyLabel}`}
                  </Badge>
                </button>
              ) : null}
            </div>
            {onDismissResponse && !busy ? (
              <IconButton label="Dismiss message" onClick={onDismissResponse}>
                <X />
              </IconButton>
            ) : null}
          </div>
          {error ? (
            <Text bare size="meta" className="max-h-32 overflow-y-auto text-danger select-text">
              {error}
            </Text>
          ) : answer ? (
            <Text bare size="meta" className="max-h-40 overflow-y-auto whitespace-pre-wrap text-cream select-text">
              {answer}
            </Text>
          ) : null}
        </div>
      ) : null}

      <form
        onSubmit={handleFormSubmit}
        className={cn(
          "flex items-center gap-1.5 rounded-xl border bg-charcoal-workspace/95 px-2 py-1.5 shadow-2xl backdrop-blur-md",
          listening
            ? "border-tone-blue"
            : companionMood === "paused"
              ? "border-tone-amber"
              : busy
                ? "border-tone-violet/60"
                : "border-charcoal-border-strong",
        )}
      >
        <div
          role="presentation"
          title="Drag Buddy"
          onMouseDown={onDragHandleMouseDown}
          className="flex h-8 w-5 shrink-0 cursor-grab items-center justify-center text-cream-muted active:cursor-grabbing"
        >
          <GripVertical className="size-4" aria-hidden />
        </div>

        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          placeholder={
            listening
              ? "Listening… speak a command"
              : mode === "guide"
                ? "How do I mute my mic? (Guide never clicks)"
                : mode === "dry_run"
                  ? "Preview an action without clicking…"
                  : "Talk or type a command… (Esc ×2 stops all)"
          }
          aria-label="Buddy command"
          className="h-8 min-w-0 flex-1 bg-transparent px-1 text-control text-cream-bright placeholder:text-cream-muted focus:outline-none"
        />

        <Badge tone={modeMeta.tone} className="hidden sm:inline-flex">
          {privateMode ? `${modeMeta.short} · Private` : modeMeta.short}
        </Badge>

        {hasText ? (
          <IconButton type="submit" variant="primary" label="Run command">
            <ArrowUp />
          </IconButton>
        ) : busy ? (
          <IconButton variant="danger" label="Stop buddy" onClick={onStop}>
            <Square />
          </IconButton>
        ) : (
          <IconButton
            variant={listening ? "danger" : "quiet"}
            label={listening ? "Stop listening" : "Start voice command"}
            hint={
              voiceAvailable
                ? listening
                  ? "Stop voice capture and run"
                  : "Speak a desktop command locally"
                : "Configure your local Whisper server in the Buddy menu or Settings → Agents → Buddy"
            }
            onClick={onVoiceToggle}
          >
            {listening ? <MicOff /> : <Mic />}
          </IconButton>
        )}

        <IconButton
          label="Buddy options"
          aria-expanded={showConfig}
          onClick={() => setShowConfig((open) => !open)}
        >
          <SlidersHorizontal />
        </IconButton>

        <IconButton label="Hide Buddy" onClick={onHide}>
          <X />
        </IconButton>
      </form>
    </div>
  );
}
