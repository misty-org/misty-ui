// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { usePopoverMenu } from "../src/popover_manager";
import { useScope } from "../src/scope";
import { noteHandlers } from "../src/note_commands";

const NAVIGATION = [
  { command: "reference.nextFootnote", label: "notes.nextFootnote" },
  { command: "reference.previousFootnote", label: "notes.previousFootnote" },
  { command: "reference.nextEndnote", label: "notes.nextEndnote" },
  { command: "reference.previousEndnote", label: "notes.previousEndnote" },
] as const;

const DIALOGS = [
  { command: "reference.noteSettings", label: "notes.settingsCommand" },
  { command: "reference.convertNotes", label: "notes.convertCommand" },
] as const;

/** `editor.html` line 2687: the References band's Notes dropdown (`note_commands.ts`). */
export function RefNotesMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("refNotes");
  const row = (item: { command: string; label: string }) => (
    <button
      key={item.command}
      type="button"
      role="menuitem"
      className="menu-item"
      data-command={item.command}
      onMouseDown={(event) => event.preventDefault()}
      onClick={(event) => {
        event.preventDefault();
        noteHandlers(scope).run(item.command);
      }}
    >
      {t(item.label)}
    </button>
  );
  return (
    <div id="refNotesMenu" className="context-menu" role="menu" aria-label={t("notes.menu.label")} {...menu}>
      {NAVIGATION.map(row)}
      <div className="menu-divider" />
      {DIALOGS.map(row)}
    </div>
  );
}
