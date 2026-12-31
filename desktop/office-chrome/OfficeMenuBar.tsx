// SPDX-License-Identifier: Apache-2.0

import * as React from "react";
import { Search } from "lucide-react";
import { cn } from "../src/classNames";
import { Button } from "../src/controls/Button";
import { Kbd } from "../src/display/Kbd";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "../src/overlays/DropdownMenu";
import { OfficeGlyph } from "./OfficeIcons";

export type OfficeMenuItemSpec =
  | { kind: "separator"; id?: string }
  | {
      kind?: "item";
      id: string;
      label: string;
      icon?: string;
      shortcut?: string;
      checked?: boolean;
      disabled?: boolean;
      danger?: boolean;
      hidden?: boolean;
      onSelect?: () => void;
      children?: readonly OfficeMenuItemSpec[];
    };

export interface OfficeMenuSection {
  id: string;
  label: string;
  items: readonly OfficeMenuItemSpec[];
}

export interface OfficeMenuBarProps {
  menus: readonly OfficeMenuSection[];
  /** Optional leading slot (e.g. document name / save state). */
  leading?: React.ReactNode;
  /** Optional trailing slot (e.g. mode badge, share/export actions). */
  trailing?: React.ReactNode;
  /** If provided, renders a compact ⌘K command-palette trigger button. */
  onOpenCommandPalette?: () => void;
  commandPaletteHint?: string;
  className?: string;
}

function renderMenuItems(items: readonly OfficeMenuItemSpec[]): React.ReactNode {
  const visible = items.filter((item) => item.kind === "separator" || !item.hidden);
  return visible.map((item, idx) => {
    if (item.kind === "separator") {
      return <DropdownMenuSeparator key={item.id ?? `sep-${idx}`} />;
    }
    if (item.children && item.children.length > 0) {
      return (
        <DropdownMenuSub key={item.id}>
          <DropdownMenuSubTrigger disabled={item.disabled} className="gap-2">
            {item.icon ? <OfficeGlyph name={item.icon} size={14} className="text-cream-muted" /> : null}
            <span className="flex-1 truncate">{item.label}</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>{renderMenuItems(item.children)}</DropdownMenuSubContent>
        </DropdownMenuSub>
      );
    }
    if (typeof item.checked === "boolean") {
      return (
        <DropdownMenuCheckboxItem
          key={item.id}
          checked={item.checked}
          disabled={item.disabled}
          onSelect={() => item.onSelect?.()}
        >
          <span className="flex-1 truncate">{item.label}</span>
          {item.shortcut ? (
            <span className="ml-4 font-mono text-micro text-cream-muted">{item.shortcut}</span>
          ) : null}
        </DropdownMenuCheckboxItem>
      );
    }
    return (
      <DropdownMenuItem
        key={item.id}
        disabled={item.disabled}
        variant={item.danger ? "danger" : "default"}
        onSelect={() => item.onSelect?.()}
        className="gap-2"
      >
        {item.icon ? <OfficeGlyph name={item.icon} size={14} className="shrink-0 text-cream-muted" /> : null}
        <span className="flex-1 truncate">{item.label}</span>
        {item.shortcut ? (
          <span className="ml-4 font-mono text-micro text-cream-muted">{item.shortcut}</span>
        ) : null}
      </DropdownMenuItem>
    );
  });
}

export function OfficeMenuBar({
  menus,
  leading,
  trailing,
  onOpenCommandPalette,
  commandPaletteHint = "⌘K",
  className,
}: OfficeMenuBarProps) {
  const [openId, setOpenId] = React.useState<string | null>(null);

  return (
    <div
      role="menubar"
      aria-label="Editor menu bar"
      data-slot="office-menu-bar"
      className={cn(
        "flex h-9 shrink-0 items-center gap-1 border-b border-charcoal-border bg-charcoal-bg px-2 text-cream select-none",
        className,
      )}
    >
      {leading ? <div className="mr-1 flex min-w-0 items-center gap-1.5">{leading}</div> : null}

      <div className="flex min-w-0 items-center gap-0.5">
        {menus.map((section) => (
          <DropdownMenu
            key={section.id}
            open={openId === section.id}
            onOpenChange={(next) => setOpenId(next ? section.id : null)}
          >
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="quiet"
                size="sm"
                role="menuitem"
                aria-haspopup="menu"
                aria-expanded={openId === section.id}
                onMouseEnter={() => {
                  if (openId !== null && openId !== section.id) setOpenId(section.id);
                }}
                className={cn(
                  "h-7 px-2 text-caption font-medium text-cream hover:text-cream-bright",
                  openId === section.id && "bg-control-active text-cream-bright",
                )}
              >
                {section.label}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-[210px]">
              {renderMenuItems(section.items)}
            </DropdownMenuContent>
          </DropdownMenu>
        ))}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        {onOpenCommandPalette ? (
          <Button
            type="button"
            variant="quiet"
            size="sm"
            onClick={onOpenCommandPalette}
            className="h-7 gap-2 border border-charcoal-border bg-charcoal-card px-2 text-caption text-cream-muted hover:text-cream-bright"
          >
            <Search size={13} strokeWidth={1.75} aria-hidden="true" />
            <span>Commands</span>
            <Kbd>{commandPaletteHint}</Kbd>
          </Button>
        ) : null}
        {trailing}
      </div>
    </div>
  );
}
