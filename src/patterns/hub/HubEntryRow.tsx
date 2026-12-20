import type { ReactNode } from "react";
import { Palette, Plug, Puzzle, Server, Sparkles, Terminal, FileCode2 } from "lucide-react";
import { cn } from "../../class_names";
import { Button } from "../../controls/Button";
import { Badge } from "../../display/Badge";
import { Text } from "../../display/Text";
import { hasMark, Mark } from "../../icons/Mark";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import type { PluginArtPalette } from "../plugins/PluginCardArt";

export type HubFallbackKind =
  | "extension"
  | "connector"
  | "skill"
  | "mcp"
  | "terminal"
  | "theme"
  | "file";

export interface HubEntryRowProps {
  id: string;
  name: string;
  summary?: string;
  source?: string;
  meta?: string;
  /** Official mark id/alias resolved by `@misty/ui`'s `Mark` library (`marks.json`). */
  mark?: string | null;
  /** Fallback Lucide icon when no official mark exists for this item. */
  fallbackIcon?: HubFallbackKind;
  /** Optional 2x2 palette preview for theme packs. */
  preview?: readonly PluginArtPalette[];
  /** Custom leading icon node if not using Mark/preview. */
  icon?: ReactNode;
  active?: boolean;
  /** True when installed/connected/discovered. */
  installed?: boolean;
  /** True when currently enabled/running/connected (drives soft live pulse dot). */
  live?: boolean;
  statusLabel?: string;
  hasUpdate?: boolean;
  actionLabel?: string;
  actionVariant?: "primary" | "secondary" | "quiet";
  actionDisabled?: boolean;
  /** Stagger index for subtle entrance fade. */
  index?: number;
  onSelect: () => void;
  onAction?: () => void;
  className?: string;
}

export function HubFallbackGlyph({ kind, className }: { kind: HubFallbackKind; className?: string }) {
  const cls = cn("size-4 text-cream-muted", className);
  switch (kind) {
    case "connector":
      return <Plug className={cls} strokeWidth={1.75} aria-hidden />;
    case "skill":
      return <Sparkles className={cls} strokeWidth={1.75} aria-hidden />;
    case "mcp":
      return <Server className={cls} strokeWidth={1.75} aria-hidden />;
    case "terminal":
      return <Terminal className={cls} strokeWidth={1.75} aria-hidden />;
    case "theme":
      return <Palette className={cls} strokeWidth={1.75} aria-hidden />;
    case "file":
      return <FileCode2 className={cls} strokeWidth={1.75} aria-hidden />;
    case "extension":
    default:
      return <Puzzle className={cls} strokeWidth={1.75} aria-hidden />;
  }
}

function PaletteSwatch({ preview }: { preview: readonly PluginArtPalette[] }) {
  const colors = preview.flatMap((p) => [p.background, p.surface, p.accent, p.foreground]).slice(0, 4);
  while (colors.length < 4) colors.push(colors[0] ?? "currentColor");
  return (
    <span
      aria-hidden
      className="grid size-8 shrink-0 grid-cols-2 grid-rows-2 overflow-hidden rounded-md border border-charcoal-border"
    >
      {colors.map((color, idx) => (
        <span
          key={idx}
          style={{
            background: /^#[a-f0-9]{6}$/i.test(color) ? color : "currentColor",
          }}
        />
      ))}
    </span>
  );
}

/**
 * Uniform, scannable registry row for Misty's Hub across Extensions, Connectors,
 * Skills, MCP, and the global Installed view. Uses official `@misty/ui` `Mark`
 * artwork with neutral surfaces — never synthetic neon tiles.
 */
export function HubEntryRow({
  name,
  summary,
  source,
  meta,
  mark,
  fallbackIcon = "extension",
  preview,
  icon,
  active = false,
  installed = false,
  live = false,
  statusLabel,
  hasUpdate = false,
  actionLabel,
  actionVariant,
  actionDisabled = false,
  index,
  onSelect,
  onAction,
  className,
}: HubEntryRowProps) {
  const delayMs = index !== undefined ? Math.min(index * 24, 192) : 0;
  const resolvedVariant = actionVariant ?? (hasUpdate || !installed ? "secondary" : "quiet");
  const showOfficialMark = Boolean(mark && hasMark(mark));

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={active}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      style={index !== undefined ? { animationDelay: `${delayMs}ms` } : undefined}
      className={cn(
        "misty-hub-row flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-left outline-none",
        "outline-none",
        active
          ? "border-charcoal-border-strong bg-row-active"
          : "border-charcoal-border bg-charcoal-card hover:border-charcoal-border-strong hover:bg-row-hover",
        className,
      )}
    >
      {icon ? (
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-cream-muted">
          {icon}
        </span>
      ) : preview?.length ? (
        <PaletteSwatch preview={preview} />
      ) : showOfficialMark ? (
        <span className="inline-flex size-8 shrink-0 items-center justify-center">
          <Mark of={mark} size={20} aria-hidden />
        </span>
      ) : (
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-charcoal-border bg-row-hover">
          <HubFallbackGlyph kind={fallbackIcon} />
        </span>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Text size="meta" weight="medium" tone="bright" className="min-w-0 truncate">
            {name}
          </Text>
          {source ? (
            <Badge variant="outline" className="shrink-0">
              {source}
            </Badge>
          ) : null}
          {installed && statusLabel ? (
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 text-caption",
                live ? "text-tone-green" : "text-cream-muted",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "relative size-1.5 rounded-full bg-current",
                  live && "misty-hub-live-dot",
                )}
              />
              {statusLabel}
            </span>
          ) : null}
          {hasUpdate ? (
            <Badge tone="blue" className="shrink-0">
              Update
            </Badge>
          ) : null}
        </div>
        {summary ? (
          <OverflowFadeText className="mt-0.5 text-caption text-cream-muted">
            {summary}
          </OverflowFadeText>
        ) : null}
      </div>

      {meta ? (
        <Text size="caption" tone="muted" className="hidden shrink-0 whitespace-nowrap xl:inline">
          {meta}
        </Text>
      ) : null}

      {actionLabel && onAction ? (
        <Button
          size="sm"
          variant={resolvedVariant}
          disabled={actionDisabled}
          onClick={(e) => {
            e.stopPropagation();
            onAction();
          }}
        >
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
