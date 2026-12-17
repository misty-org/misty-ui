// Adapted from Orca browser-pane/assemble-chrome/toolbar/browser-reload-control.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { RefreshCw, RotateCw, X } from "lucide-react";
import { useState } from "react";
import { IconButton } from "../controls/IconButton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../overlays/DropdownMenu";
import { MenuItem } from "../overlays/MenuItem";

export interface BrowserReloadControlProps {
  showStop: boolean;
  disabled: boolean;
  onStop?(): void;
  onReload(): void;
  onHardReload?(): void;
}

export function BrowserReloadControl({
  showStop,
  disabled,
  onStop,
  onReload,
  onHardReload,
}: BrowserReloadControlProps) {
  const [open, setOpen] = useState(false);
  const label = showStop ? "Stop loading" : "Reload";
  const primary = showStop ? onStop : onReload;
  const glyph = showStop ? <X /> : <RotateCw />;
  if (disabled || !onHardReload) {
    return (
      <IconButton
        label={label}
        disabled={disabled && !showStop}
        onClick={primary}
      >
        {glyph}
      </IconButton>
    );
  }
  // Only a primary button press stops an in-flight load. Explicit menu
  // choices always request fresh navigation, even while a page is loading.
  return (
    <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <IconButton
          label={label}
          hint={label + " · Right-click for more options"}
          tooltipControl={
            open ? { open: false, onOpenChange: () => {} } : undefined
          }
          onPointerDown={(event) => {
            if (event.button === 0) event.preventDefault();
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            if (!event.repeat) primary?.();
          }}
          onClick={primary}
          onContextMenu={(event) => {
            event.preventDefault();
            setOpen(true);
          }}
        >
          {glyph}
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <MenuItem icon={RotateCw} label="Reload" onSelect={onReload} />
        <MenuItem
          icon={RefreshCw}
          label="Hard reload"
          shortcut="⌘⇧R"
          onSelect={onHardReload}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
