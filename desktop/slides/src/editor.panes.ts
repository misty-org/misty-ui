// SPDX-License-Identifier: Apache-2.0

// Format Shape side pane state & actions — rendered in React via `SlidesSidePanel.tsx`.

import { state, request, status } from "./editor.core";
import { register } from "./commands";
import * as selection from "./editor.selection";
import * as slides from "./editor.slides";
import { palette } from "./editor.shapes";
import { errorDialog } from "./editor.dialogs";
import * as host from "./editor.panehost";
import { editorSignal } from "./domRoot";
import { setSlidesUi, type FormatPageId } from "./slidesUiStore";

export type FormatPage = FormatPageId;

const EMU_PER_INCH = 914400;
let page: FormatPage = "fill";

const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));

export function formatInches(emu: number): string {
  return `${(emu / EMU_PER_INCH).toFixed(2)}"`;
}

export function parseFormatLength(text: string): number | null {
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*("|in|cm|mm|pt)?\s*$/i.exec(text);
  if (!m) return null;
  const v = parseFloat(m[1]);
  const units: Record<string, number> = { '"': EMU_PER_INCH, in: EMU_PER_INCH, cm: 360000, mm: 36000, pt: 12700 };
  const per = units[(m[2] || '"').toLowerCase()];
  return Math.round(v * per);
}

export async function applyFormatLook(label: string, fn: string, args: unknown[]): Promise<void> {
  const s = state.deck && selection.hasSelection() ? selection.selectedShape() : null;
  if (!s) return;
  const index = state.current;
  try {
    const r = await request({ op: "build", fn, args: [index, s.node, ...args] }, { priority: 9 });
    selection.noteUndoState(r.undo);
    if (r.value) { await slides.redrawSlide(index); status(label); }
    else status(`${label}: nothing changed`);
  } catch (e) {
    errorDialog(`Misty Slides could not change that shape: ${label.toLowerCase()}.`, errorMessage(e));
  }
}

export async function openFormatColorPicker(title: string, noneLabel: string, onPick: (spec: string) => void): Promise<void> {
  const colours = await palette();
  setSlidesUi({
    popover: {
      kind: "color",
      title,
      colours,
      noneLabel,
      onPick: (spec) => { setSlidesUi({ popover: null }); onPick(spec); },
    },
  });
}

export function setFormatTab(next: FormatPage): void {
  page = next;
  setSlidesUi({ formatPaneTab: next });
}

export function applyFormatSizeOrPos(field: "cx" | "cy" | "x" | "y" | "rot", raw: string): boolean {
  const s = state.deck && selection.hasSelection() ? selection.selectedShape() : null;
  if (!s) return false;
  if (field === "rot") {
    const deg = parseFloat(String(raw).replace("°", ""));
    if (!Number.isFinite(deg)) { status("Rotation: enter a number in degrees"); return false; }
    if (s.flags & 16) { status("This shape's rotation is locked"); return true; }
    selection.place({ rot: ((deg % 360) + 360) % 360 });
    return true;
  }
  const emu = parseFormatLength(raw);
  if (field === "cx" || field === "cy") {
    if (emu == null || emu < 0 || emu > 51206400) { status('Enter a size, e.g. 1.5" or 4 cm'); return false; }
    if (s.flags & 8) { status("This shape's size is locked"); return true; }
    selection.place({ [field]: emu });
    return true;
  }
  if (emu == null || Math.abs(emu) > 51206400) { status('Enter a position, e.g. 1.5" or 4 cm'); return false; }
  if (s.flags & 4) { status("This shape's position is locked"); return true; }
  selection.place({ [field]: emu });
  return true;
}

export function applyFormatOutlineWidth(raw: string): boolean {
  const emu = parseFormatLength(/^\s*[\d.]+\s*$/.test(raw) ? `${raw} pt` : raw);
  if (emu == null || emu <= 0 || emu > 20116800) {
    status("Width: enter a positive number in pt");
    return false;
  }
  void applyFormatLook("Outline Weight", "set_shape_outline", [1, String(emu)]);
  return true;
}

export function refresh(): void {
  if (!isOpen()) return;
  const s = state.deck && selection.hasSelection() ? selection.selectedShape() : null;
  setSlidesUi({ formatShape: s ? { ...s } : null, formatPaneTab: page });
}

export function open(which: FormatPage = "fill"): void {
  page = which;
  host.open("format");
}

export function close(): void {
  host.close("format");
}

export const isOpen = (): boolean => host.isOpen("format");

export function registerPaneCommands(): void {
  host.registerPane("format", {
    title: "Format Shape",
    open: () => { refresh(); },
    refresh: () => { refresh(); },
    closed: () => { setSlidesUi({ formatShape: null }); },
  });
  const has = (): boolean => !!state.deck && selection.hasSelection();
  register("format.shape-pane", { label: "Format Shape…", enabled: has, checked: () => isOpen() && page !== "size", run: () => (isOpen() && page !== "size" ? close() : open("fill")) });
  register("format.size-pane", { label: "Size and Position…", enabled: has, run: () => open("size") });
  register("format.text-pane", { label: "Format Text Effects…", enabled: has, run: () => open("text") });
  const signal = editorSignal();
  document.addEventListener("misty-slides-changed", () => { if (isOpen()) refresh(); }, { signal });
}
