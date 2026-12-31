// SPDX-License-Identifier: Apache-2.0

import * as React from "react";
import { Command as CommandPrimitive } from "cmdk";
import { Search } from "lucide-react";
import {
  CommandPalette,
  CommandPaletteGroup,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
} from "../src/overlays/CommandPalette";
import { Dialog, DialogContent, DialogTitle } from "../src/overlays/Dialog";
import { OfficeGlyph } from "./OfficeIcons";

export interface OfficeCommandSpec {
  id: string;
  label: string;
  group?: string;
  keywords?: string;
  shortcut?: string;
  icon?: string;
  disabled?: boolean;
  run: () => void;
}

export interface OfficeCommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commands: readonly OfficeCommandSpec[];
  placeholder?: string;
  title?: string;
}

export function OfficeCommandPalette({
  open,
  onOpenChange,
  commands,
  placeholder = "Search commands…",
  title = "Command palette",
}: OfficeCommandPaletteProps) {
  const grouped = React.useMemo(() => {
    const map = new Map<string, OfficeCommandSpec[]>();
    for (const cmd of commands) {
      if (cmd.disabled) continue;
      const g = cmd.group ?? "Commands";
      const list = map.get(g) ?? [];
      list.push(cmd);
      map.set(g, list);
    }
    return [...map.entries()];
  }, [commands]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md" className="p-0">
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <CommandPalette className="max-h-[420px]">
          <div className="flex items-center gap-2 border-b border-charcoal-border px-3 py-2.5">
            <Search size={15} strokeWidth={1.75} className="shrink-0 text-cream-muted" aria-hidden="true" />
            <CommandPaletteInput autoFocus placeholder={placeholder} />
          </div>
          <CommandPaletteList className="max-h-[360px] p-1.5">
            <CommandPrimitive.Empty className="py-6 text-center text-meta text-cream-muted">
              No matching commands
            </CommandPrimitive.Empty>
            {grouped.map(([groupName, items]) => (
              <CommandPaletteGroup key={groupName} heading={groupName}>
                {items.map((cmd) => (
                  <CommandPaletteItem
                    key={cmd.id}
                    value={`${cmd.label} ${cmd.group ?? ""} ${cmd.keywords ?? ""}`}
                    onSelect={() => {
                      onOpenChange(false);
                      cmd.run();
                    }}
                  >
                    {cmd.icon ? <OfficeGlyph name={cmd.icon} size={15} className="text-cream-muted" /> : null}
                    <span className="min-w-0 flex-1 truncate">{cmd.label}</span>
                    {cmd.shortcut ? (
                      <span className="ml-auto font-mono text-micro text-cream-muted">{cmd.shortcut}</span>
                    ) : null}
                  </CommandPaletteItem>
                ))}
              </CommandPaletteGroup>
            ))}
          </CommandPaletteList>
        </CommandPalette>
      </DialogContent>
    </Dialog>
  );
}
