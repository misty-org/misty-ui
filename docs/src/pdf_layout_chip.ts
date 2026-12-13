// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The status-bar PDF layout chip (owner, 2026-11-01, `docs/109` UX-051).
//
// Switching a PDF between its flowing reconstruction and its exact page layout
// was reachable only from File ▸ PDF, the palette and the import summary: a
// reader looking at a PDF had no sign on screen of which of the two they were
// in, nor a short way to the other. Word shows nothing at all (it converts once
// and forgets the PDF); this is the status-bar readout-plus-menu shape the
// interface-language and zoom controls beside it already use.
//
// Shown ONLY while the open document is a PDF session (`pdfOrigin`); hidden
// otherwise, so a DOCX reader never sees it. The label names the layout in
// force and the button opens a two-row radio menu whose rows run the SAME
// registry rows as View ▸ Page display ▸ PDF layout (`pdf_commands.mjs`
// `layoutCommands`), so the chip, the menu and the palette cannot disagree.
//
// No new visual style: the chip is the text-language chip's class and the menu
// is the zoom menu's (`context-menu`, `menu-item`, `menu-check`). Keyboard:
// it is a button with `aria-haspopup="menu"`; Enter/Space opens the menu with
// focus on the checked row, arrows walk it (`menu_keys.mjs`), Escape closes
// and returns focus. Its label is written only when it is shown, after the
// catalogue has landed (`chrome-raw-keys.spec.mjs`).
import { t } from "./i18n";
import { LAYOUT_EXACT_COMMAND, LAYOUT_FLOWING_COMMAND, pdfLayoutOf } from "./pdf_commands";
import type { PdfCommandRow, PdfLayoutSource } from "./pdf_commands";
import { closePopover, definePopover, popoverIsOpen } from "./popover_manager";
import { currentScope, defineLocal, defineSlice } from "./scope";

/** One row of the chip's menu: whether it is the layout in force, and whether it can run. */
export interface PdfLayoutChipRow {
  checked: boolean;
  disabled: boolean;
}

/** What the chip (`ui/PdfLayoutStatus.tsx`) and its menu (`ui/PdfLayoutMenu.tsx`) render: the layout in force
 *  ("" hides the chip), its name and spoken label, and the menu's rows by command id. */
export const pdfLayoutChipSlice = defineSlice("pdfLayoutChip", () => ({
  layout: "" as "" | "flowing" | "exact",
  name: "",
  spoken: null as string | null,
  rows: {} as Readonly<Record<string, PdfLayoutChipRow>>,
}));

/** The menu's press, for `ui/PdfLayoutMenu.tsx`. */
export const pdfLayoutChipHooks = defineLocal("pdfLayoutChip", () => ({
  pick: null as ((command: string) => void) | null,
}));

/** The glyph for each layout: text that wraps, or a page as drawn. Both are
 *  glyphs the chrome already uses, so the self-hosted icon subset has them. */
export const PDF_LAYOUT_ICON = { flowing: "wrap_text", exact: "fit_page" };

/** The editor context the chip reads. */
export interface PdfLayoutChipEditor {
  readonly doc: PdfLayoutSource | null;
  readonly pdfCommands?: { layoutCommands?: () => PdfCommandRow[] } | null;
}

/** A popover `popover_manager.mjs` registered. */
export interface PdfLayoutChipPopover {
  close(): void;
}

export interface PdfLayoutChipIo {
  registerPopover: (button: HTMLElement, menu: HTMLElement, reflect: () => void) => PdfLayoutChipPopover;
}

export interface PdfLayoutChip {
  reflect: () => void;
}

/**
 * Installs the chip on the editor context `ed` (docs/177).
 *
 * @param {object} ed reads `doc` and `pdfCommands`.
 * @param {object} io
 * @param {Function} io.registerPopover `popover_manager.mjs`'s.
 * @returns {{reflect: () => void}}
 */
export function createPdfLayoutChip(ed: PdfLayoutChipEditor, io?: PdfLayoutChipIo): PdfLayoutChip {
  const scope = currentScope();
  const rows = () => ed.pdfCommands?.layoutCommands?.() ?? [];

  /** Syncs the menu's checks from the registry rows, on every open. */
  function reflectMenu() {
    const next: Record<string, PdfLayoutChipRow> = {};
    for (const row of rows()) next[row.id] = { checked: row.checked === true, disabled: row.enabled === false };
    pdfLayoutChipSlice.set(scope, { rows: next });
  }

  const popover = definePopover("pdfLayout", reflectMenu, {}, scope);
  pdfLayoutChipHooks(scope).pick = (command) => {
    if (pdfLayoutChipSlice.get(scope).rows[command]?.disabled) return;
    const row = rows().find((candidate) => candidate.id === command);
    popover.close();
    // The checked row is the command's own refusal ("already open as …"), said
    // in the status line; anything else reopens the PDF in that layout.
    row?.run();
  };

  /** Shows the chip for a PDF session, names its layout, and hides it for any
   *  other document. O(1); called on every open and every relabel. */
  function reflect() {
    const layout = pdfLayoutOf(ed.doc);
    if (!layout) {
      pdfLayoutChipSlice.set(scope, { layout: "" });
      if (popoverIsOpen(popover)) closePopover(popover);
      return;
    }
    const name = t(layout === "exact" ? "pdfLayout.exact" : "pdfLayout.flowing");
    const spoken = t("pdfLayout.status", { layout: name });
    pdfLayoutChipSlice.set(scope, { layout, name, spoken });
  }

  return { reflect };
}

/** The ids the chip's rows carry, for the parity test. */
export const PDF_LAYOUT_CHIP_COMMANDS = Object.freeze([LAYOUT_FLOWING_COMMAND, LAYOUT_EXACT_COMMAND]);
