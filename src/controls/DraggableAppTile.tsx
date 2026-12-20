import { AppWindowMac, GripVertical } from "lucide-react";
import * as React from "react";

import { cn } from "../class_names";
import { Badge } from "../display/Badge";
import { Text } from "../display/Text";

export interface DraggableAppTileProps {
  /** Display name of the running app bundle or binary (e.g. "Misty" or "Misty-test"). */
  appName: string;
  /** Whether the running executable is enclosed in a macOS `.app` bundle. */
  isAppBundle?: boolean;
  /** Short helper line under the name. */
  hint?: string;
  /** Optional path shown in tooltip / title. */
  appPath?: string;
  /** Starts the native OS file-URL drag session on left mousedown. */
  onDragStartNative: () => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Tactile draggable app card used in macOS permission onboarding so users can drag Misty
 * straight into System Settings → Privacy & Security (Screen Recording / Accessibility).
 */
export function DraggableAppTile({
  appName,
  isAppBundle = true,
  hint = "Drag into System Settings",
  appPath,
  onDragStartNative,
  disabled = false,
  className,
}: DraggableAppTileProps) {
  const handleMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    onDragStartNative();
  };

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={`Drag ${appName} into System Settings`}
      aria-disabled={disabled || undefined}
      title={appPath ? `${appName} — ${appPath}` : appName}
      data-slot="draggable-app-tile"
      onMouseDown={handleMouseDown}
      className={cn(
        "group flex w-full select-none items-center gap-3 rounded-xl border border-dashed border-charcoal-border-strong bg-charcoal-workspace/80 px-3 py-2.5 text-left transition-colors",
        disabled
          ? "cursor-not-allowed opacity-50"
          : "cursor-grab hover:border-tone-blue/60 hover:bg-charcoal-active/70 active:cursor-grabbing",
        className,
      )}
    >
      <GripVertical
        aria-hidden
        className="size-4 shrink-0 text-cream-muted transition-colors group-hover:text-cream-bright"
      />
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-charcoal-border-strong bg-charcoal-card text-cream-bright shadow-sm">
        <AppWindowMac aria-hidden className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <Text bare size="control" weight="semibold" className="truncate text-cream-bright">
            {appName}
          </Text>
          <Badge variant="outline">{isAppBundle ? ".app" : "binary"}</Badge>
        </div>
        <Text bare size="caption" tone="muted" className="truncate">
          {hint}
        </Text>
      </div>
    </div>
  );
}
