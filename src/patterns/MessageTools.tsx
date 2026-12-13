import { MoreHorizontal } from "lucide-react";
import * as React from "react";

import { IconButton } from "../controls/IconButton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../overlays/DropdownMenu";
import { MenuCheckItem, MenuItem, MenuSeparator, type MenuIcon } from "../overlays/MenuItem";

export type MessageTool = {
  /** Stable key, the same for a tool in every chat ("react", "reply", "edit", "thread", "copy"…). */
  id: string;
  icon: Exclude<MenuIcon, React.ReactElement>;
  /** What it does, in sentence case: the button's tooltip and the menu row's text. */
  label: string;
  onSelect: () => void;
  /** Also a button in the bar, before the ⋯. At most three tools are, counting `lead`. */
  quick?: boolean;
  /** A toggle (a thumbs up given): its button fills and its menu row is checked. */
  pressed?: boolean;
  /** Deletes: its row comes last, after a separator, in the danger color. */
  danger?: boolean;
  disabled?: boolean;
  /** Why a disabled tool can't be used now ("Wait for the turn to end"): its button's tooltip and its
   * menu row's tooltip say it. */
  reason?: string;
};

/**
 * A message's own tools, the same in every chat, a person's or an agent's: its few quick tools as
 * buttons (React, Reply or Edit, Create thread), then a ⋯ that lists every tool, and the same rows
 * on a right-click (`MessageToolRows` in the row's `ContextMenuContent`). What a tool does may differ
 * with who wrote the message (a thread with an agent is a session of its own), but the bar is one.
 * The order is fixed so a tool sits in one place everywhere: React, Reply, Edit, Create thread,
 * Pin, Copy, Select text (on a touch screen only, where a long press opens the tools rather than
 * selecting), Hand off, then a reply's own (Good response, Bad response, Ask again, Try again),
 * and Delete last. Leave out a tool that doesn't apply; never reorder. It goes in
 * `ChannelMessage`'s `tools`, which sizes its buttons. `lead` is a quick tool that opens its own
 * popup, such as the emoji picker's trigger; it comes first.
 */
export function MessageTools({
  tools,
  lead,
  open,
  onOpenChange,
}: {
  tools: readonly MessageTool[];
  lead?: React.ReactNode;
  /** The ⋯ menu open or shut, so the message stays lit while it is. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const quick = tools.filter((tool) => tool.quick).slice(0, lead ? 2 : 3);
  return (
    <>
      {lead}
      {quick.map((tool) => {
        const Icon = tool.icon;
        return (
          <IconButton
            key={tool.id}
            label={tool.label}
            hint={tool.disabled ? tool.reason : undefined}
            aria-pressed={tool.pressed}
            disabled={tool.disabled}
            data-tool={tool.id}
            onClick={tool.onSelect}
          >
            <Icon />
          </IconButton>
        );
      })}
      {tools.length ? (
        <DropdownMenu open={open} onOpenChange={onOpenChange}>
          <DropdownMenuTrigger asChild>
            <IconButton label="More">
              <MoreHorizontal />
            </IconButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" aria-label="Message actions">
            <MessageToolRows tools={tools} />
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </>
  );
}

/**
 * Every tool of a message as menu rows, in `MessageTools`' order: the ⋯ menu's rows, and the same
 * rows in the message's right-click menu.
 */
export function MessageToolRows({ tools }: { tools: readonly MessageTool[] }) {
  const kept = tools.filter((tool) => !tool.danger);
  const deleting = tools.filter((tool) => tool.danger);
  return (
    <>
      {kept.map((tool) =>
        tool.pressed === undefined ? (
          <MenuItem
            key={tool.id}
            icon={tool.icon}
            label={tool.label}
            disabled={tool.disabled}
            reason={tool.disabled ? tool.reason : undefined}
            onSelect={tool.onSelect}
          />
        ) : (
          <MenuCheckItem
            key={tool.id}
            icon={tool.icon}
            label={tool.label}
            checked={tool.pressed}
            disabled={tool.disabled}
            reason={tool.disabled ? tool.reason : undefined}
            closeOnSelect
            onCheckedChange={tool.onSelect}
          />
        ),
      )}
      {deleting.length ? (
        <>
          {kept.length ? <MenuSeparator /> : null}
          {deleting.map((tool) => (
            <MenuItem
              key={tool.id}
              icon={tool.icon}
              label={tool.label}
              danger
              disabled={tool.disabled}
              reason={tool.disabled ? tool.reason : undefined}
              onSelect={tool.onSelect}
            />
          ))}
        </>
      ) : null}
    </>
  );
}
