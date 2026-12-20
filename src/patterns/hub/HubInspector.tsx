import type { ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "../../class_names";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import { hasMark, Mark } from "../../icons/Mark";
import { ThemeArt, type PluginArtPalette } from "../plugins/PluginCardArt";
import { HubFallbackGlyph, type HubFallbackKind } from "./HubEntryRow";

export interface HubInspectorDetail {
  label: string;
  value: string;
  mono?: boolean;
}

export interface HubInspectorProps {
  /** Key used to trigger subtle crossfade when switching selected items. */
  itemKey: string;
  title: string;
  subtitle?: string;
  source?: string;
  summary?: string;
  /** Official mark id/alias resolved by `@misty/ui`'s `Mark` library (`marks.json`). */
  mark?: string | null;
  fallbackIcon?: HubFallbackKind;
  preview?: readonly PluginArtPalette[];
  icon?: ReactNode;
  details?: readonly HubInspectorDetail[];
  /** Optional rich slot for OAuth flows, BYO token forms, scope checkboxes, or plugin settings. */
  children?: ReactNode;
  /** Left-hand footer slot (destructive or fallback action such as Remove / Cancel). */
  footerStart?: ReactNode;
  /** Right-hand footer slot (positive action such as Install / Connect / Update). */
  footerEnd?: ReactNode;
  onClose?: () => void;
  className?: string;
}

/**
 * Precision right-side inspector pane for Hub entries. Follows DESIGN.md:
 * square internal 1px seam, official `@misty/ui` `Mark` artwork, positive action
 * always on the right, and subtle fade on switch.
 */
export function HubInspector({
  itemKey,
  title,
  subtitle,
  source,
  summary,
  mark,
  fallbackIcon = "extension",
  preview,
  icon,
  details,
  children,
  footerStart,
  footerEnd,
  onClose,
  className,
}: HubInspectorProps) {
  const showOfficialMark = Boolean(mark && hasMark(mark));

  return (
    <div className={cn("flex h-full min-h-0 flex-col bg-charcoal-card", className)}>
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-charcoal-border px-4">
        <Text size="caption" weight="medium" tone="muted" className="truncate">
          {source ?? "Details"}
        </Text>
        {onClose ? (
          <IconButton label="Close inspector" size="sm" onClick={onClose}>
            <X />
          </IconButton>
        ) : null}
      </div>

      <div
        key={itemKey}
        className="misty-hub-panel misty-scrollbar-stable flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4"
      >
        <div className="flex items-center gap-3">
          {icon ? (
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-charcoal-border bg-row-hover text-cream">
              {icon}
            </span>
          ) : showOfficialMark ? (
            <span className="inline-flex size-9 shrink-0 items-center justify-center">
              <Mark of={mark} size={24} aria-hidden />
            </span>
          ) : (
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-charcoal-border bg-row-hover">
              <HubFallbackGlyph kind={fallbackIcon} className="size-5" />
            </span>
          )}
          <div className="min-w-0">
            <Text as="h2" size="body" weight="semibold" tone="bright" className="truncate">
              {title}
            </Text>
            {subtitle ? (
              <Text size="caption" tone="muted" className="truncate">
                {subtitle}
              </Text>
            ) : null}
          </div>
        </div>

        {summary ? (
          <Text size="meta" tone="muted" wrap>
            {summary}
          </Text>
        ) : null}

        {preview?.length ? (
          <div className="relative h-16 overflow-hidden rounded-lg border border-charcoal-border">
            <ThemeArt palettes={preview} />
          </div>
        ) : null}

        {children}

        {details?.length ? (
          <div className="space-y-1.5">
            <Text size="caption" weight="medium" tone="bright">
              Details
            </Text>
            <div className="divide-y divide-charcoal-border overflow-hidden rounded-lg border border-charcoal-border bg-charcoal-bg">
              {details.map((row) => (
                <div
                  key={`${row.label}:${row.value}`}
                  className="flex items-start justify-between gap-3 px-3 py-2 text-caption"
                >
                  <span className="shrink-0 text-cream-muted">{row.label}</span>
                  <span
                    className={cn(
                      "min-w-0 break-all text-right text-cream",
                      row.mono && "font-mono text-micro",
                    )}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {footerStart || footerEnd ? (
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-charcoal-border bg-charcoal-bg px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">{footerStart}</div>
          <div className="flex shrink-0 items-center gap-2">{footerEnd}</div>
        </div>
      ) : null}
    </div>
  );
}
