// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Borders and shading for a table (`docs/153` `table.borders-dialog`).
//
// ## The competitive standard
//
// * **Word** — Table Design ▸ Borders ▸ Borders and Shading…: a Setting column
//   (None, Box, All, Grid, Custom), Style / Color / Width, a PREVIEW whose edges
//   you click to switch on and off (top, bottom, left, right and the two inside
//   lines), "Apply to: Table / Cell", and a Shading tab with a fill.
// * **ONLYOFFICE** — Table ▸ Advanced settings ▸ Borders & Background: the same
//   clickable preview (`web-apps/apps/documenteditor/main/app/view/
//   TableSettingsAdvanced.js`, its `CellBorders`/`TableBorders` preview), border
//   presets, size, colour and a background fill, applied to the table or the
//   selected cells.
// * **Google Docs** — no dialog: a per-cell border width/colour/dash picker in
//   the table toolbar, no inside lines as a unit.
//
// **Followed: Word**, with ONLYOFFICE's single panel (one card, not two tabs):
// a 1280 x 720 viewport has to hold it, and the two references agree on every
// control in it. The pen offers the six line styles the renderer draws apart and
// the seven widths the cell-format popover offers (`table_cell_chrome.mjs`), so
// the two border surfaces cannot disagree about what a border can be.
//
// ## What this module is
//
// The pure edge-diagram MODEL (`toggleEdge`, `presetEdges`, `bordersPatch`) that
// a node test drives, and the dialog wiring around it. The dialog opens on the
// engine's own reading of the current borders — per line, for the selected cells
// or the whole table, inside lines included (`tableBorderState`) — and Apply is
// ONE engine call (`applyTableBorders`), so it is one undo step.
import type { WasmDocument, EditResult } from "../pkg/misty_docs_wasm";
import { t } from "./i18n";
import { defineModal } from "./modal";
import { currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";
import {
  BORDER_STYLES,
  BORDER_WEIGHTS_EIGHTH_POINTS,
  DEFAULT_BORDER_STYLE,
  DEFAULT_BORDER_WEIGHT_EIGHTH_POINTS,
} from "./table_cell_chrome";

export type BorderLine = "top" | "bottom" | "left" | "right" | "insideH" | "insideV";

export type BorderEdgeState = "on" | "off" | "mixed" | "unavailable";

export type BorderPreset = "none" | "box" | "all" | "inside";

export type BorderEdges = Record<string, BorderEdgeState>;

export interface BorderPen {
  style: string;
  size: number;
  color: string;
}

export interface TableBorderState {
  edges?: Record<string, string>;
  pen?: BorderPen | null;
  shading?: string | null;
}

export interface BordersPatchArgs {
  scope: string;
  initial: Record<string, string>;
  edges: Record<string, string>;
  initialPen: BorderPen | null;
  pen: BorderPen;
  initialShading: string;
  shading: string;
}

export interface BordersPatch {
  scope: string;
  edges?: Record<string, string>;
  style?: string;
  size?: number;
  color?: string;
  shading?: string;
}

export interface TableBordersModalOptions {
  initialFocus: () => HTMLElement | null;
  fallbackFocus: () => HTMLElement | null;
  defaultAction: () => void;
}

export interface TableBordersModal {
  open(): void;
  close(): void;
}

export interface TableBordersDialogDeps {
  doc: () => WasmDocument | null;
  caretNode: () => string;
  cellRange: () => readonly (string | undefined)[] | null;
  runEdit: (fn: () => EditResult, options?: { gate?: boolean }) => Promise<boolean>;
  status: (text: string, kind?: string) => void;
  registerModal?: (element: HTMLElement, options: TableBordersModalOptions) => TableBordersModal;
  onButton: (element: HTMLElement, handler: () => void) => void;
  fallbackFocus: () => HTMLElement | null;
  afterEdit: () => void;
}

export interface TableBordersDialog {
  open(): boolean;
  apply(): Promise<boolean>;
}

/** The six lines of the preview, Word's order. */
export const BORDER_LINES: readonly BorderLine[] = Object.freeze(["top", "bottom", "left", "right", "insideH", "insideV"]);

/** The four outer lines. */
const OUTER: readonly string[] = Object.freeze(["top", "bottom", "left", "right"]);

/** The preset buttons, Word's Setting column: None, Box, All, and Grid's
 *  half — the inside lines alone. */
export const BORDER_PRESETS: readonly BorderPreset[] = Object.freeze(["none", "box", "all", "inside"]);

const STATES = new Set<string>(["on", "off", "mixed", "unavailable"]);

/** The diagram's state from the engine's `tableBorderState` reading: every
 *  line, `on` | `off` | `mixed` | `unavailable`. A line the engine did not name
 *  is unavailable rather than guessed. O(1). */
export function edgesFromState(state: TableBorderState | null | undefined): BorderEdges {
  const edges: BorderEdges = {};
  for (const line of BORDER_LINES) {
    const value = state?.edges?.[line];
    edges[line] = value !== undefined && STATES.has(value) ? (value as BorderEdgeState) : "unavailable";
  }
  return edges;
}

/** One click on a line of the preview: on goes off, off and mixed go on (Word
 *  draws a mixed line whole on the first click). An unavailable line — an
 *  inside line of a single row or column — does not move. O(1). */
export function toggleEdge(edges: BorderEdges, line: string): BorderEdges {
  const current = edges[line];
  if (!current || current === "unavailable") return edges;
  return { ...edges, [line]: current === "on" ? "off" : "on" };
}

/** A preset applied to the diagram. `none` clears every line, `box` draws the
 *  outline and clears the inside, `all` draws every line, `inside` draws the
 *  inside lines and leaves the outline as it is. Unavailable lines stay
 *  unavailable. O(1). */
export function presetEdges(edges: BorderEdges, preset: string): BorderEdges {
  const next: BorderEdges = { ...edges };
  for (const line of BORDER_LINES) {
    if (next[line] === "unavailable") continue;
    const outer = OUTER.includes(line);
    if (preset === "none") next[line] = "off";
    else if (preset === "all") next[line] = "on";
    else if (preset === "box") next[line] = outer ? "on" : "off";
    else if (preset === "inside" && !outer) next[line] = "on";
  }
  return next;
}

/** Which preset the diagram currently IS, or "" for a custom one — so the
 *  matching preset button reads as pressed. O(1). */
export function presetOf(edges: BorderEdges): BorderPreset | "" {
  for (const preset of BORDER_PRESETS) {
    const shaped = presetEdges(edges, preset);
    if (preset === "inside") continue; // leaves the outline alone, so it matches too eagerly
    if (BORDER_LINES.every((line) => shaped[line] === edges[line])) return preset;
  }
  return "";
}

const samePen = (a: BorderPen | null | undefined, b: BorderPen | null | undefined): boolean => !!a && !!b && a.style === b.style && Number(a.size) === Number(b.size) && String(a.color).toLowerCase() === String(b.color).toLowerCase();

/**
 * The `applyTableBorders` patch for what the reader CHANGED, or `null` when
 * nothing did.
 *
 * A line is sent when its on/off state moved. When the PEN moved, every line
 * that is on is sent too, because that is what choosing a new style and
 * pressing OK means in Word: the lines shown in the preview are drawn with it.
 * A mixed line the reader did not touch is never sent, so it keeps whatever
 * each cell had. Shading is sent when it moved. O(lines).
 *
 * @param {object} args
 * @param {string} args.scope           "cells" | "table"
 * @param {Record<string,string>} args.initial  the diagram as opened
 * @param {Record<string,string>} args.edges    the diagram now
 * @param {{style,size,color}|null} args.initialPen
 * @param {{style,size,color}} args.pen
 * @param {string} args.initialShading  "#rrggbb", "" or "mixed"
 * @param {string} args.shading         "#rrggbb" or "" (no fill)
 * @returns {object|null}
 */
export function bordersPatch({ scope, initial, edges, initialPen, pen, initialShading, shading }: BordersPatchArgs): BordersPatch | null {
  const penMoved = !samePen(initialPen, pen);
  const changed: Record<string, string> = {};
  for (const line of BORDER_LINES) {
    const now = edges[line];
    if (now !== "on" && now !== "off") continue;
    if (now !== initial[line] || (penMoved && now === "on")) changed[line] = now;
  }
  const patch: BordersPatch = { scope };
  if (Object.keys(changed).length > 0) {
    patch.edges = changed;
    patch.style = BORDER_STYLES.includes(pen.style) ? pen.style : DEFAULT_BORDER_STYLE;
    patch.size = Number(pen.size) || DEFAULT_BORDER_WEIGHT_EIGHTH_POINTS;
    patch.color = pen.color;
  }
  if (shading !== initialShading) patch.shading = shading ? shading : "none";
  return Object.keys(patch).length > 1 ? patch : null;
}

/** A CSS border for a pen, so the preview draws what the page will. O(1). */
export function penCss(pen: Partial<BorderPen> | null | undefined): string {
  const style = ({ single: "solid", double: "double", dotted: "dotted", dashed: "dashed", dotDash: "dashed", dotDotDash: "dotted" } as Record<string, string>)[pen?.style ?? ""] ?? "solid";
  // Eighth-points to CSS px at 96 dpi, and never less than one device line;
  // a double needs three px to show two.
  const px = Math.max(style === "double" ? 3 : 1, Math.round(((Number(pen?.size) || 4) / 8) * (96 / 72)));
  return `${px}px ${style} ${pen?.color ?? "#000000"}`;
}

/** What the Borders and shading dialog shows: the diagram, the pen, the scope and the fill, as the reader has
 *  them now. The preview, the presets' pressed state and the fill's enablement are drawn from these. */
export const tableBordersSlice = defineSlice("tableBorders", () => ({
  edges: edgesFromState(null),
  style: DEFAULT_BORDER_STYLE as string,
  width: String(DEFAULT_BORDER_WEIGHT_EIGHTH_POINTS),
  color: "#000000",
  scope: "table",
  fill: "#ffffff",
  noFill: true,
}));

/** The dialog's handlers and the dialog itself, which `createTableBordersDialog` installs. */
export const tableBordersLocal = defineLocal("tableBorders", () => ({
  active: null as TableBordersDialog | null,
  toggleEdge: (_line: string): void => {},
  preset: (_preset: string): void => {},
  scopeChanged: (): void => {},
  apply: (): void => {},
  cancel: (): void => {},
}));

/** The element name a preview line's button is handed over under. */
export const borderEdgeRef = (line: string): string => `tableBorders:edge:${line}`;

/** The dialog as the command tree, the palette and the ribbon reach it. Before
 *  the editor boots it is a no-op. */
export const tableBordersDialog = Object.freeze({
  open: (scope: DocsScope = currentScope()) => tableBordersLocal(scope).active?.open() ?? false,
});

/**
 * Builds the dialog and installs it behind `tableBordersDialog`.
 *
 * `io`: `doc()`, `caretNode()`, `cellRange()` (`[anchor, focus]` or null),
 * `runEdit(fn, options)`, `status(text, kind)`, `onButton`,
 * `fallbackFocus()`, `afterEdit()`.
 */
export function createTableBordersDialog(io: TableBordersDialogDeps, scope: DocsScope = currentScope()): TableBordersDialog | null {
  const local = tableBordersLocal(scope);
  const state = () => tableBordersSlice.get(scope);

  /** What the dialog opened on, and the diagram now. */
  let opened: { edges: BorderEdges; pen: BorderPen | null; shading: string } | null = null;

  const pen = (): BorderPen => {
    const now = state();
    return {
      style: BORDER_STYLES.includes(now.style) ? now.style : DEFAULT_BORDER_STYLE,
      size: Number(now.width) || DEFAULT_BORDER_WEIGHT_EIGHTH_POINTS,
      color: now.color || "#000000",
    };
  };
  const shading = () => (state().noFill ? "" : state().fill);

  /** The corners the dialog acts on: the drawn cell range, else the caret's cell. */
  function corners(): [string, string] | null {
    const range = io.cellRange();
    if (range?.[0]) return [range[0], range[1] ?? ""];
    const caret = io.caretNode();
    return caret ? [caret, ""] : null;
  }

  /** Reads the engine's state for the current scope. False when there is no table. */
  function read(): boolean {
    const doc = io.doc();
    const ends = corners();
    if (!doc || !ends) return false;
    let engineState: TableBorderState;
    try {
      engineState = JSON.parse(doc.tableBorderState(ends[0], ends[1], state().scope)) as TableBorderState;
    } catch (error) {
      io.status((error as Error | null)?.message ?? String(error), "warn");
      return false;
    }
    const patch: Partial<ReturnType<typeof state>> = { edges: edgesFromState(engineState) };
    const initialPen = engineState.pen ?? null;
    if (initialPen) {
      patch.style = BORDER_STYLES.includes(initialPen.style) ? initialPen.style : DEFAULT_BORDER_STYLE;
      patch.width = BORDER_WEIGHTS_EIGHTH_POINTS.includes(initialPen.size)
        ? String(initialPen.size)
        : String(DEFAULT_BORDER_WEIGHT_EIGHTH_POINTS);
      patch.color = initialPen.color;
    }
    const fill = engineState.shading;
    patch.noFill = !fill || fill === "mixed";
    if (fill && fill !== "mixed") patch.fill = fill;
    tableBordersSlice.set(scope, patch);
    // The pen as the CONTROLS now show it, so an untouched control is not a
    // change; and `null` when nothing is drawn, so the first line the reader
    // adds is drawn with whatever pen they see.
    opened = { edges: { ...state().edges }, pen: initialPen ? pen() : null, shading: fill === "mixed" ? "mixed" : shading() };
    return true;
  }

  const modal = defineModal("tableBorders", {
    initialFocus: () => {
      const edges = state().edges;
      const line = BORDER_LINES.find((candidate) => edges[candidate] !== "unavailable");
      return (line ? elementOf(scope, borderEdgeRef(line)) : null) ?? elementOf(scope, "tableBordersScope");
    },
    fallbackFocus: io.fallbackFocus,
    defaultAction: () => void apply(),
  }, scope);

  async function apply(): Promise<boolean> {
    const doc = io.doc();
    const ends = corners();
    if (!doc || !ends || !opened) return false;
    const patch = bordersPatch({
      scope: state().scope,
      initial: opened.edges,
      edges: state().edges,
      initialPen: opened.pen,
      pen: pen(),
      initialShading: opened.shading,
      shading: shading(),
    });
    if (!patch) {
      modal.close();
      return true;
    }
    const landed = await io.runEdit(() => doc.applyTableBorders(ends[0], ends[1], JSON.stringify(patch)), { gate: true });
    if (landed) {
      modal.close();
      io.status(t("tableBorders.applied"));
      io.afterEdit();
    }
    return landed;
  }

  local.toggleEdge = (line) => tableBordersSlice.set(scope, (now) => ({ edges: toggleEdge(now.edges, line) }));
  local.preset = (preset) => tableBordersSlice.set(scope, (now) => ({ edges: presetEdges(now.edges, preset) }));
  // A different "Apply to" is a different set of lines, so the diagram re-reads.
  local.scopeChanged = () => void read();
  local.apply = () => void apply();
  local.cancel = () => modal.close();

  const instance: TableBordersDialog = {
    open() {
      const range = io.cellRange();
      // A drawn cell range opens on Cells; a bare caret opens on Table, which
      // is where ONLYOFFICE's table settings start. Word opens a caret on Cell;
      // we deliberately do not, because borders a reader meant for the table
      // landing on one cell is the more surprising of the two mistakes.
      tableBordersSlice.set(scope, { scope: range?.[0] ? "cells" : "table" });
      if (!read()) return false;
      modal.open();
      return true;
    },
    apply,
  };
  // The Table band's face of `table.borderStyle` (`ribbon_faces.mjs` declares
  // the identity; a face keeps its own handler). #918 shipped the button stamped
  // and enabled with no handler at all, so the ribbon's Borders and shading did
  // nothing while the menu, the palette and the right-click menu opened this
  // dialog. Bound here, beside the dialog it opens, through `onButton` like the
  // dialog's own controls.
  const bandButton = elementOf(scope, "tableBordersBtn");
  if (bandButton) io.onButton(bandButton, () => instance.open());
  local.active = instance;
  return instance;
}
