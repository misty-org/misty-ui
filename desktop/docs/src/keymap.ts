// SPDX-License-Identifier: Apache-2.0

import { APPLE_PLATFORM, STANDARD_PLATFORM, formatShortcut, matchesShortcut } from "./keyboard";

export type KeymapScope = typeof APP_SCOPE | typeof EDITOR_SCOPE;

export interface KeymapRow {
  chord: string;
  command: string;
  scope: KeymapScope;
  platform?: string;
}

export interface ChordCommandOptions {
  inEditor?: boolean;
}

export const APP_SCOPE = "app" as const;
export const EDITOR_SCOPE = "editor" as const;

export const KEYMAP: KeymapRow[] = [
  { chord: "⌘⇧P", command: "help.commands", scope: APP_SCOPE },
  { chord: "⌘S", command: "file.save", scope: APP_SCOPE },
  { chord: "⌘P", command: "file.print", scope: APP_SCOPE },
  { chord: "⌘F", command: "edit.find", scope: APP_SCOPE },
  { chord: "⌘H", command: "edit.replace", scope: APP_SCOPE, platform: STANDARD_PLATFORM },
  { chord: "⌘⇧H", command: "edit.replace", scope: APP_SCOPE, platform: APPLE_PLATFORM },
  { chord: "⌘⌥⇧H", command: "file.versionHistory", scope: APP_SCOPE },

  { chord: "⌘Z", command: "edit.undo", scope: EDITOR_SCOPE },
  { chord: "⌘⇧Z", command: "edit.redo", scope: EDITOR_SCOPE },
  { chord: "⌘Y", command: "edit.redo", scope: EDITOR_SCOPE },
  { chord: "⌘X", command: "edit.cut", scope: EDITOR_SCOPE },
  { chord: "⌘C", command: "edit.copy", scope: EDITOR_SCOPE },
  { chord: "⌘V", command: "edit.paste", scope: EDITOR_SCOPE },
  { chord: "⌘⇧V", command: "edit.pasteText", scope: EDITOR_SCOPE },
  { chord: "⌘A", command: "edit.selectAll", scope: EDITOR_SCOPE },

  { chord: "⌘B", command: "format.bold", scope: EDITOR_SCOPE },
  { chord: "⌘I", command: "format.italic", scope: EDITOR_SCOPE },
  { chord: "⌘U", command: "format.underline", scope: EDITOR_SCOPE },
  { chord: "⌘⇧X", command: "format.strike", scope: EDITOR_SCOPE },
  { chord: "⌘]", command: "format.grow", scope: EDITOR_SCOPE },
  { chord: "⌘[", command: "format.shrink", scope: EDITOR_SCOPE },
  { chord: "⌘⇧C", command: "format.painter", scope: EDITOR_SCOPE },
  { chord: "⌃Space", command: "format.clear", scope: EDITOR_SCOPE, platform: STANDARD_PLATFORM },

  { chord: "⌘L", command: "paragraph.align.start", scope: EDITOR_SCOPE },
  { chord: "⌘E", command: "paragraph.align.center", scope: EDITOR_SCOPE },
  { chord: "⌘R", command: "paragraph.align.end", scope: EDITOR_SCOPE },
  { chord: "⌘J", command: "paragraph.align.justify", scope: EDITOR_SCOPE },
  { chord: "⌘⇧L", command: "paragraph.list.bullet", scope: EDITOR_SCOPE },
  { chord: "⌘M", command: "paragraph.indent.increase", scope: EDITOR_SCOPE },
  { chord: "⌘⇧M", command: "paragraph.indent.decrease", scope: EDITOR_SCOPE },
  { chord: "⌘1", command: "paragraph.spacing.100", scope: EDITOR_SCOPE },
  { chord: "⌘5", command: "paragraph.spacing.150", scope: EDITOR_SCOPE },
  { chord: "⌘2", command: "paragraph.spacing.200", scope: EDITOR_SCOPE },
  { chord: "⌘⌥1", command: "paragraph.heading.1", scope: EDITOR_SCOPE },
  { chord: "⌘⌥2", command: "paragraph.heading.2", scope: EDITOR_SCOPE },
  { chord: "⌘⌥3", command: "paragraph.heading.3", scope: EDITOR_SCOPE },
  { chord: "⌘⌥0", command: "paragraph.normal", scope: EDITOR_SCOPE },

  { chord: "⌘K", command: "insert.link", scope: EDITOR_SCOPE },
  { chord: "⌘⌥D", command: "insert.endnote", scope: EDITOR_SCOPE },
  { chord: "⌘⇧Space", command: "insert.nonBreakingSpace", scope: EDITOR_SCOPE },
  { chord: "⇧⏎", command: "insert.lineBreak", scope: EDITOR_SCOPE },
  { chord: "⌘⏎", command: "layout.break.page", scope: EDITOR_SCOPE },

  { chord: "⌥⇧→", command: "table.column.grow", scope: EDITOR_SCOPE },
  { chord: "⌥⇧←", command: "table.column.shrink", scope: EDITOR_SCOPE },
  { chord: "⌥⇧↓", command: "table.row.grow", scope: EDITOR_SCOPE },
  { chord: "⌥⇧↑", command: "table.row.shrink", scope: EDITOR_SCOPE },
  { chord: "⌘⇧⏎", command: "table.splitTable", scope: EDITOR_SCOPE },
  { chord: "⌥X", command: "insert.symbolByCode", scope: EDITOR_SCOPE, platform: STANDARD_PLATFORM },
  { chord: "⌘⌥X", command: "insert.symbolByCode", scope: EDITOR_SCOPE, platform: APPLE_PLATFORM },

  { chord: "⌘=", command: "view.zoomIn", scope: APP_SCOPE },
  { chord: "⌘-", command: "view.zoomOut", scope: APP_SCOPE },
  { chord: "⌘8", command: "view.formattingMarks", scope: APP_SCOPE },
  { chord: "F6", command: "view.region.next", scope: APP_SCOPE },
  { chord: "⇧F6", command: "view.region.previous", scope: APP_SCOPE },

  { chord: "⌘⌥M", command: "review.comment", scope: APP_SCOPE },
  { chord: "⌘⇧E", command: "review.mode.cycle", scope: APP_SCOPE },
  { chord: "⌘⇧G", command: "tools.wordCount", scope: APP_SCOPE },
  { chord: "⌘/", command: "plugin.actions", scope: EDITOR_SCOPE },
  { chord: "⌘'", command: "plugin.proofing.next", scope: EDITOR_SCOPE },
  { chord: "⌘;", command: "plugin.proofing.previous", scope: EDITOR_SCOPE },
  { chord: "⌥⏎", command: "plugin.proofing.open", scope: EDITOR_SCOPE },
  { chord: "⌘⌥⏎", command: "review.acceptNext", scope: EDITOR_SCOPE },
  { chord: "⌘⌥⌫", command: "review.rejectNext", scope: EDITOR_SCOPE },
];

export function shortcutForCommand(commandId: string, platform: string, keymap: readonly KeymapRow[] = KEYMAP): string | undefined {
  return keymap.find(
    (row) => row.command === commandId && (!row.platform || row.platform === platform),
  )?.chord;
}

export function chordTitle(label: string, commandId: string, platform: string, keymap: readonly KeymapRow[] = KEYMAP): string {
  const chord = shortcutForCommand(commandId, platform, keymap);
  return chord ? `${label} (${formatShortcut(chord, platform)})` : label;
}

export function chordCommand(event: KeyboardEvent, platform: string, { inEditor = true }: ChordCommandOptions = {}, keymap: readonly KeymapRow[] = KEYMAP): string | null {
  if (!event.metaKey && !event.ctrlKey && !event.altKey && !isFunctionKey(event.key)) return null;
  for (const row of keymap) {
    if (row.platform && row.platform !== platform) continue;
    if (row.scope === EDITOR_SCOPE && !inEditor) continue;
    if (matchesShortcut(row.chord, event, platform)) return row.command;
  }
  return null;
}

function isFunctionKey(key: unknown): boolean {
  return typeof key === "string" && key.length >= 2 && key.length <= 3 && key[0] === "F" && key[1] >= "1" && key[1] <= "9";
}
