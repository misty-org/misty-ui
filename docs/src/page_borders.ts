// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Page borders: Word's Borders and Shading ▸ Page Border, as a dialog (HF-193).
//
// The whole stack below the chrome existed — `PageBorders` in the model, import
// of `w:pgBorders`, the layout's page-border module, the painter, the writer —
// and nothing could add, change or remove one. `setPageBorders` is the one
// facade write (`SetSectionPageBorders`, one operation per section, one undo
// step), `pageBorders` the read.
//
// THE SHAPE, FROM THE REFERENCES.
//
//   * Word: Design ▸ Page Borders opens Borders and Shading on its Page Border
//     tab — Setting (None, Box, Shadow, 3-D, Custom), Style, Color, Width, Art,
//     a preview whose four edge buttons switch each edge, "Apply to" (Whole
//     document, This section, first page only, all except first page), and
//     Options (measure from Edge of page or Text, and four margins).
//   * ONLYOFFICE ships no page-border dialog at all: no view, no locale key, no
//     API method; sdkjs touches `pgBorders` only in serialisation
//     (`docs/153` row `page.borders`). So this is ahead of them, not parity.
//   * Google Docs has no page borders.
//
// So: Word's controls that the model carries. The four edges are checkboxes
// (Word's preview buttons, as a keyboard-reachable list), "Show on" is Word's
// first-page / all-but-first split of Apply to, and "Apply to" keeps Word's
// Whole document / This section. NOT offered, and said here rather than
// pretended: Art borders (`w:pgBorders` art values need a glyph set the painter
// does not draw), Shadow and 3-D (two-tone edges), and per-edge margins — one
// spacing applies to all four, because the dialog writes the four edges alike.
//
// The dialog writes what it shows. An imported border whose edges differ opens
// on its top edge's values, and the edge checkboxes reflect which edges exist.
import { t } from "./i18n";
import { defineModal } from "./modal";
import type { ModalOptions } from "./modal";
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { currentScope, defineLocal, defineSlice, elementOf } from "./scope";

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface PageBorderEdge {
  style: string;
  sizeEighthPoints: number;
  color: RgbColor;
  spacePoints: number;
}

export interface PageBordersValue {
  display?: string;
  offsetFrom?: string;
  top?: PageBorderEdge;
  bottom?: PageBorderEdge;
  start?: PageBorderEdge;
  end?: PageBorderEdge;
}

export interface PageBordersForm {
  edges?: string[];
  style: string;
  sizeEighthPoints: number;
  color: string;
  spacePoints: number;
  display: string;
  offsetFrom: string;
}

export interface PageBordersRead {
  borders?: PageBordersValue | null;
  section?: unknown;
  sections?: unknown[];
}

export interface PageBordersIo {
  getDoc: () => WasmDocument | null | undefined;
  selectionNode: () => string | null | undefined;
  runEdit: (thunk: () => unknown, options?: object) => Promise<boolean>;
  setStatus: (text: string, kind?: string) => void;
  fallbackFocus: ModalOptions["fallbackFocus"];
}

export interface PageBorders {
  open(): void;
}

export type EdgeName = "top" | "bottom" | "start" | "end";

/** Word's line widths, in eighth-points (`w:sz`). */
export const BORDER_WIDTHS: readonly number[] = Object.freeze([2, 4, 6, 8, 12, 18, 24, 36, 48]);

/** The line styles offered, as `ST_Border` tokens the painter draws. */
export const BORDER_STYLES: readonly string[] = Object.freeze(["single", "double", "dotted", "dashed", "dotDash", "triple", "thick", "wave"]);

/** The four edges, in the model's names, with the control that switches each. */
const EDGES: readonly (readonly [EdgeName, string])[] = Object.freeze([
  ["top", "pageBordersTop"],
  ["bottom", "pageBordersBottom"],
  ["start", "pageBordersLeft"],
  ["end", "pageBordersRight"],
]);

/** Word's defaults for a new border: 24pt from the page edge, 4pt from text. */
const DEFAULT_SPACE: Readonly<Record<string, number>> = Object.freeze({ page: 24, text: 4 });

/** `#rrggbb` → the model's `{r, g, b}`; black for anything unreadable. */
export function rgbOf(hex: unknown): RgbColor {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex ?? ""));
  return m ? { r: parseInt(m[1]!, 16), g: parseInt(m[2]!, 16), b: parseInt(m[3]!, 16) } : { r: 0, g: 0, b: 0 };
}

/** The model's `{r, g, b}` → `#rrggbb`, black when absent (`w:color="auto"`). */
export function hexOf(color: RgbColor | null | undefined): string {
  if (!color) return "#000000";
  return `#${[color.r, color.g, color.b].map((c) => Number(c).toString(16).padStart(2, "0")).join("")}`;
}

/**
 * The `PageBorders` value the dialog's fields describe, in the model's camelCase
 * shape. No edge checked is the empty value, which removes the borders — and
 * then `display` and `offsetFrom` go too, so "None" leaves nothing behind.
 *
 * Pure, so the mapping the dialog applies is a unit test's business.
 *
 * @param {{edges: string[], style: string, sizeEighthPoints: number, color: string,
 *          spacePoints: number, display: string, offsetFrom: string}} form
 */
export function bordersFromForm(form: PageBordersForm): PageBordersValue {
  const edges = new Set(form.edges ?? []);
  if (edges.size === 0) return {};
  const space = Math.max(0, Math.min(31, Math.round(Number(form.spacePoints) || 0)));
  const edge: PageBorderEdge = {
    style: form.style || "single",
    sizeEighthPoints: Number(form.sizeEighthPoints) || 4,
    color: rgbOf(form.color),
    spacePoints: space,
  };
  const out: PageBordersValue = { display: form.display || "allPages", offsetFrom: form.offsetFrom || "page" };
  for (const [name] of EDGES) if (edges.has(name)) out[name] = { ...edge };
  return out;
}

/** What the Page borders dialog's fields show. `styles` and `widths` are the options the two selects offer: the
 *  fixed lists, joined by any imported value they did not hold. */
export const pageBordersSlice = defineSlice("pageBorders", () => ({
  edges: { top: true, bottom: true, start: true, end: true } as Readonly<Record<EdgeName, boolean>>,
  styles: BORDER_STYLES,
  style: "single",
  widths: BORDER_WIDTHS,
  width: String(BORDER_WIDTHS[0]),
  color: "#000000",
  spacing: "24",
  display: "allPages",
  offsetFrom: "page",
  applyTo: "document",
  several: true,
}));

/** The dialog's handlers, for its component. */
export const pageBordersHooks = defineLocal("pageBorders", () => ({
  apply: (): void => {},
  close: (_reason: string): void => {},
  setSpacing: (_value: string): void => {},
  setOffsetFrom: (_value: string): void => {},
}));

/**
 * Wires the Page borders dialog.
 *
 * @param {object} io
 * @param {() => object|null} io.getDoc
 * @param {() => string|null} io.selectionNode the caret's paragraph, or null
 * @param {(thunk: () => unknown, options?: object) => Promise<boolean>} io.runEdit
 * @param {(text: string, kind?: string) => void} io.setStatus
 * @param {() => Element|null} io.fallbackFocus
 * @returns {{open: () => void}}
 */
export function createPageBorders(io: PageBordersIo): PageBorders {
  const scope = currentScope();

  let state: PageBordersRead | null = null;
  const modal = defineModal("pageBorders", {
    initialFocus: () => elementOf(scope, "pageBordersTop"),
    fallbackFocus: io.fallbackFocus,
    defaultAction: () => void apply(),
  }, scope);

  /** Paints the fields from the engine's answer for the caret's section. */
  function reflect(read: PageBordersRead) {
    state = read;
    const b: PageBordersValue = read.borders ?? {};
    const first = b.top ?? b.bottom ?? b.start ?? b.end ?? null;
    const current = pageBordersSlice.get(scope);
    // A section with no border opens on a box, all four edges on: whoever opened
    // Page borders came to add one. One that has a border shows its own edges.
    const edges = { top: true, bottom: true, start: true, end: true };
    for (const [name] of EDGES) edges[name] = first ? !!b[name] : true;
    let styles = current.styles;
    let style = first && BORDER_STYLES.includes(first.style) ? first.style : "single";
    if (first && !BORDER_STYLES.includes(first.style)) {
      // An imported token this list does not offer joins it rather than being
      // silently rewritten to "single" on Apply.
      if (!styles.includes(first.style)) styles = [...styles, first.style];
      style = first.style;
    }
    const size = first?.sizeEighthPoints ?? 4;
    const widths = current.widths.includes(size) ? current.widths : [...current.widths, size];
    const offsetFrom = b.offsetFrom === "text" ? "text" : "page";
    pageBordersSlice.set(scope, {
      edges,
      styles,
      style,
      widths,
      width: String(size),
      color: hexOf(first?.color),
      offsetFrom,
      spacing: String(first?.spacePoints ?? DEFAULT_SPACE[offsetFrom]),
      display: ["allPages", "firstPage", "notFirstPage"].includes(b.display as string) ? (b.display as string) : "allPages",
      // "Apply to" only means something with more than one section.
      several: (read.sections?.length ?? 0) > 1,
      applyTo: "document",
    });
  }

  function open() {
    const doc = io.getDoc();
    if (!doc) {
      io.setStatus(t("command.needsDocument"), "error");
      return;
    }
    const raw = doc.pageBorders(io.selectionNode() ?? "");
    const read = raw && raw !== "null" ? (JSON.parse(raw) as PageBordersRead | null) : null;
    if (!read) {
      io.setStatus(t("pageBorders.noSection"), "error");
      return;
    }
    reflect(read);
    modal.open();
  }

  async function apply() {
    const doc = io.getDoc();
    if (!doc || !state) return;
    // Out of range is refused at the field, in the browser's own words, and the
    // dialog stays open — never clamped in silence (`docs/141` TBL-25).
    const spacing = elementOf<HTMLInputElement>(scope, "pageBordersSpacing");
    if (spacing && !spacing.checkValidity()) {
      spacing.reportValidity();
      return;
    }
    const form = pageBordersSlice.get(scope);
    const borders = bordersFromForm({
      edges: EDGES.filter(([name]) => form.edges[name]).map(([name]) => name),
      style: form.style,
      sizeEighthPoints: Number(form.width),
      color: form.color,
      spacePoints: Number(form.spacing),
      display: form.display,
      offsetFrom: form.offsetFrom,
    });
    const sections = form.applyTo === "section" ? [state.section] : state.sections;
    const landed = await io.runEdit(() => doc.setPageBorders(JSON.stringify({ sections, borders })), { gate: true });
    modal.close("apply");
    if (landed) io.setStatus(Object.keys(borders).length ? t("pageBorders.applied") : t("pageBorders.removed"));
  }

  // Switching what the spacing is measured from moves it to that origin's
  // default, as Word's Options dialog does, unless the reader already typed one.
  let spacingTouched = false;
  const hooks = pageBordersHooks(scope);
  hooks.setSpacing = (value) => {
    spacingTouched = true;
    pageBordersSlice.set(scope, { spacing: value });
  };
  hooks.setOffsetFrom = (value) => {
    pageBordersSlice.set(scope, spacingTouched ? { offsetFrom: value } : { offsetFrom: value, spacing: String(DEFAULT_SPACE[value] ?? 24) });
  };
  hooks.close = (reason) => void modal.close(reason);
  hooks.apply = () => void apply();

  return {
    open() {
      spacingTouched = false;
      open();
    },
  };
}
