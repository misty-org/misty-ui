// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { ReactNode } from "react";
import { paletteLocal, paletteRowRef, paletteSlice, type PaletteRow } from "../src/editor_palette_ui";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** The palette's overlay (`#cmdPalette`), shown and dismissed by the modal `editor_palette_ui.ts` registers. */
export function CmdPaletteOverlay({ children }: { children: ReactNode }) {
  const overlay = useModalOverlay("cmdPalette");
  return (
    <div id="cmdPalette" className="cmd-overlay" {...overlay}>
      {children}
    </div>
  );
}

/** The palette's query (`#cmdInput`): a combobox whose expanded state and active option come from `paletteSlice`. */
export function CmdPaletteInput() {
  const { t } = useT();
  const scope = useScope();
  const ref = useElementRef<HTMLInputElement>("cmdInput");
  const value = useSlice(paletteSlice, (state) => state.value);
  const rows = useSlice(paletteSlice, (state) => state.rows);
  const sel = useSlice(paletteSlice, (state) => state.sel);
  const expanded = !!rows && rows.length > 0;
  const active = expanded && sel >= 0 && sel < rows.length ? `cmdOption-${sel}` : undefined;
  return (
    <input
      ref={ref}
      id="cmdInput"
      type="text"
      placeholder={t("cmdPalette.searchCommands.placeholder")}
      autoComplete="off"
      spellCheck="false"
      aria-label={t("cmdPalette.searchCommands.label")}
      role="combobox"
      aria-controls="cmdList"
      aria-expanded={expanded}
      aria-autocomplete="list"
      aria-haspopup="listbox"
      aria-activedescendant={active}
      value={value}
      onChange={(event) => paletteLocal(scope).input?.(event.currentTarget.value)}
      onKeyDown={(event) => paletteLocal(scope).keydown?.(event.nativeEvent)}
    />
  );
}

function CmdPaletteItem({ row, index, selected }: { row: PaletteRow; index: number; selected: boolean }) {
  const scope = useScope();
  const ref = useElementRef<HTMLButtonElement>(paletteRowRef(index));
  return (
    <button
      ref={ref}
      type="button"
      className={`cmd-item${selected ? " sel" : ""}`}
      role="option"
      // A stable id per option is what `aria-activedescendant` points at; the
      // option itself must stay out of the tab order because focus never leaves
      // the query input.
      id={`cmdOption-${index}`}
      // The command id, on the row, for the same reason the context menu carries
      // it (`data-command-id`) and the ribbon buttons carry `data-command`: it
      // makes "is this capability on more than one surface?" a question the DOM can
      // answer, so a parity guard compares id sets instead of matching labels that
      // are context sensitive and carry their shortcut in the same box.
      data-command-id={row.id}
      tabIndex={-1}
      aria-selected={selected}
      disabled={row.disabled}
      title={row.title ?? undefined}
      data-command-shortcut={row.shortcut ?? undefined}
      onMouseMove={() => paletteLocal(scope).hover?.(index)}
      onClick={() => paletteLocal(scope).run?.(index)}
    >
      <span>{row.label}</span>
      <span className="cmd-hint">{row.hint}</span>
    </button>
  );
}

/** The palette's list (`#cmdList`), from `paletteSlice`: the matching commands, or the empty note. */
export function CmdPaletteList() {
  const { t } = useT();
  const listRef = useElementRef<HTMLDivElement>("cmdList");
  const rows = useSlice(paletteSlice, (state) => state.rows);
  const sel = useSlice(paletteSlice, (state) => state.sel);
  return (
    <div ref={listRef} id="cmdList" className="cmd-list" role="listbox" aria-label={t("cmdPalette.commands.label")}>
      {rows && !rows.length ? <div className="cmd-empty">No matching commands</div> : null}
      {rows?.map((row, index) => <CmdPaletteItem key={`${index}:${row.id}`} row={row} index={index} selected={index === sel} />)}
    </div>
  );
}
