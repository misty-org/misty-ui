// SPDX-License-Identifier: Apache-2.0

import { defineSlice, type DocsScope } from "./scope";

export interface ShortcutCommand {
  shortcut?: string;
  group: string;
  label: string;
  referenceRow?: { id: string; label: string };
}

export interface ShortcutRow {
  keys: string;
  label: string;
}

export type ShortcutGroup = [string, ShortcutRow[]];

interface FamilyRow extends ShortcutRow {
  chords: string[];
}

export function shortcutGroups(
  commands: Iterable<ShortcutCommand>,
  navigation: ShortcutRow[],
  format: (chord: string) => string,
): ShortcutGroup[] {
  const groups = new Map<string, ShortcutRow[]>([["Moving around", navigation]]);
  const families = new Map<string, FamilyRow>();
  for (const command of commands) {
    if (!command.shortcut) continue;
    const rows = groups.get(command.group) ?? [];
    const keys = format(command.shortcut);
    if (rows.some((row) => row.keys === keys)) continue;
    const family = command.referenceRow;
    if (family) {
      const row = families.get(family.id);
      if (row) {
        row.chords.push(keys);
        row.keys = joinChords(row.chords);
        continue;
      }
      const fresh: FamilyRow = { keys, label: family.label, chords: [keys] };
      families.set(family.id, fresh);
      rows.push(fresh);
      groups.set(command.group, rows);
      continue;
    }
    rows.push({ keys, label: command.label });
    groups.set(command.group, rows);
  }
  return [...groups]
    .filter(([, rows]) => rows.length)
    .map(([group, rows]): ShortcutGroup => [group, rows.map(({ keys, label }) => ({ keys, label }))]);
}

export function joinChords(chords: string[]): string {
  const prefix = chords[0].slice(0, -1);
  const digits = chords.map((chord) => chord.slice(-1));
  const consecutive =
    chords.length > 1 &&
    chords.every((chord) => chord.length === chords[0].length && chord.startsWith(prefix)) &&
    digits.every((digit, index) => /\d/.test(digit) && Number(digit) === Number(digits[0]) + index);
  return consecutive ? `${prefix}${digits[0]}–${digits.at(-1)}` : chords.join(" / ");
}

export const shortcutsReferenceSlice = defineSlice("shortcutsReference", () => ({
  groups: [] as readonly ShortcutGroup[],
}));

export function renderShortcutsReference(scope: DocsScope, groups: Iterable<ShortcutGroup>): void {
  shortcutsReferenceSlice.set(scope, { groups: [...groups] });
}
