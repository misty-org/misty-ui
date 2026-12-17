// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The task pane on the right: Format Shape, as PowerPoint's (`UX-003`, docs/53), one
// pane of the pane host (`editor.panehost.js`, `UX-011`).
//
// PowerPoint opens Format Shape from a group's dialog launcher (Drawing, Shape
// Styles, Size) or a shape's right-click menu. Two tabs, Shape Options and Text
// Options; Shape Options has three pages, Fill & Line, Effects and Size &
// Properties, each a stack of sections that open and close.
//
// Size and position are read from the selection and edited here (`UX-003`): a
// value typed in and committed with Enter or by leaving the box moves or sizes the
// shape, one undo step, as a drag does. Fill and Line set No fill or a solid colour,
// No line or a solid line of a colour and a width, through the same engine calls as
// Shape Fill and Shape Outline. What this build cannot change yet (gradients,
// pictures, patterns, effects, dashes from here) stays present and disabled, saying
// so, never faked (owner instruction 46).

import { state, request, status } from "./editor.core";
import { register } from "./commands";
import { icon } from "./ribbon";
import * as selection from "./editor.selection";
import * as slides from "./editor.slides";
import { openPop, palette, colourMenu } from "./editor.shapes";
import { errorDialog } from "./editor.dialogs";
import * as host from "./editor.panehost";
import { editorSignal } from "./dom_root";
import { currentScope, elementOf } from "./scope";

export type FormatPage = "fill" | "effects" | "size" | "text";

interface ShapeBox {
  node: number;
  x: number;
  y: number;
  cx: number;
  cy: number;
  rot: number;
  flags: number;
}

interface FieldBinding {
  input: HTMLInputElement;
  read: (s: ShapeBox) => string;
}

const EMU_PER_INCH = 914400;
const NOT_YET = "Not available yet in this build";

let pane: HTMLDivElement | null = null;
let page: FormatPage = "fill";        // fill | effects | size | text
let fields: FieldBinding[] = [];      // [{ input, read: () => string }]

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string | null,
  text?: string | null,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/// The selected shape's box, in EMU: `{ node, x, y, cx, cy, rot, flags }`, or `null`.
function selectedBox(): ShapeBox | null {
  if (!state.deck || !selection.hasSelection()) return null;
  return selection.selectedShape();
}

const inches = (emu: number): string => `${(emu / EMU_PER_INCH).toFixed(2)}"`;

/// A length typed as PowerPoint takes it: inches by default, or with `"`, `in`,
/// `cm`, `mm` or `pt`. EMU, or null.
function parseLength(text: string): number | null {
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*("|in|cm|mm|pt)?\s*$/i.exec(text);
  if (!m) return null;
  const v = parseFloat(m[1]);
  const units: Record<string, number> = { '"': EMU_PER_INCH, in: EMU_PER_INCH, cm: 360000, mm: 36000, pt: 12700 };
  const per = units[(m[2] || '"').toLowerCase()];
  return Math.round(v * per);
}

/// One Fill or Line edit of the selected shape, then the slide drawn again.
async function look(label: string, fn: string, args: unknown[]): Promise<void> {
  const s = selectedBox();
  if (!s) return;
  const index = state.current;
  try {
    const r = await request({ op: "build", fn, args: [index, s.node, ...args] }, { priority: 9 });
    selection.noteUndoState(r.undo);
    if (r.value) { await slides.redrawSlide(index); status(label); } else status(`${label}: nothing changed`);
  } catch (e) {
    errorDialog(`Misty Slides could not change that shape: ${label.toLowerCase()}.`, errorMessage(e));
  }
}

/* ── Building blocks ────────────────────────────────────────────────────── */

/// A section that opens and closes, as PowerPoint's ▸ Fill, ▸ Line.
function section(title: string, openInitially: boolean, body: (content: HTMLDivElement) => void): HTMLElement {
  const s = h("section", "fp-sec");
  const head = h("button", "fp-sec-head");
  head.type = "button";
  head.setAttribute("aria-expanded", openInitially ? "true" : "false");
  head.append(icon("chevron_right", 12), h("span", null, title));
  const content = h("div", "fp-sec-body");
  content.hidden = !openInitially;
  body(content);
  head.addEventListener("click", () => {
    content.hidden = !content.hidden;
    head.setAttribute("aria-expanded", content.hidden ? "false" : "true");
  });
  s.append(head, content);
  return s;
}

/// Radio buttons; `live` maps an option to what choosing it does, and the rest are
/// present and disabled.
function radios(box: HTMLElement, name: string, options: string[], live: Record<string, (() => void) | undefined> = {}): void {
  for (const o of options) {
    const run = live[o];
    const l = h("label", run ? "fp-radio" : "fp-radio is-off");
    const r = h("input");
    r.type = "radio";
    r.name = name;
    r.disabled = !run;
    if (run) r.addEventListener("change", () => { if (r.checked) run(); });
    else l.title = NOT_YET;
    l.append(r, h("span", null, o));
    box.appendChild(l);
  }
}

/// A colour button that opens PowerPoint's colour menu and gives the pick to `onPick`.
function colourField(box: HTMLElement, label: string, noneLabel: string, onPick: (spec: string) => void): void {
  const row = h("div", "fp-row");
  row.appendChild(h("span", "fp-label", label));
  const b = h("button", "fp-color");
  b.type = "button";
  b.setAttribute("aria-label", label);
  b.append(h("span", "fp-swatch"), icon("chevron_down", 10));
  b.addEventListener("click", async () => {
    const colours = await palette();
    openPop(b, "shp-menu", (p) => colourMenu(p, colours, noneLabel, onPick));
  });
  row.appendChild(b);
  box.appendChild(row);
}

/// A labelled field. With `read`, it shows a value from the selection, and with
/// `write` too it takes a typed one, committed on Enter or on leaving the box;
/// without either, it is a disabled control of the kind PowerPoint shows there.
function field(
  box: HTMLElement,
  label: string,
  kind: "text" | "color" | "check" = "text",
  read: ((s: ShapeBox) => string) | null = null,
  write: ((v: string, s: ShapeBox) => boolean | void) | null = null,
): void {
  const row = h("label", "fp-row");
  row.appendChild(h("span", "fp-label", label));
  let input: HTMLInputElement | HTMLButtonElement;
  if (kind === "color") {
    const btn = h("button", "fp-color");
    btn.type = "button";
    btn.append(h("span", "fp-swatch"), icon("chevron_down", 10));
    input = btn;
  } else if (kind === "check") {
    const chk = h("input");
    chk.type = "checkbox";
    input = chk;
  } else {
    const txt = h("input", "fp-input");
    txt.type = "text";
    input = txt;
  }
  if (read && write && input instanceof HTMLInputElement) {
    const el = input;
    const commit = (): void => {
      const s = selectedBox();
      if (!s || el.value === read(s)) return;
      if (write(el.value, s) === false) { el.value = read(s); status(`${label}: enter a number, as 1.5" or 4 cm`); }
    };
    el.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Enter") { e.preventDefault(); commit(); }
      else if (e.key === "Escape") { const s = selectedBox(); if (s) el.value = read(s); }
    });
    el.addEventListener("change", commit);
    fields.push({ input: el, read });
  } else if (read && input instanceof HTMLInputElement) {
    input.readOnly = true;
    fields.push({ input, read });
  } else {
    input.disabled = true;
    row.title = NOT_YET;
    row.classList.add("is-off");
  }
  row.appendChild(input);
  box.appendChild(row);
}

/* ── Pages ──────────────────────────────────────────────────────────────── */

const PAGES: Record<FormatPage, (body: HTMLElement) => void> = {
  fill: (body) => {
    body.append(
      section("Fill", true, (b) => {
        radios(b, "fp-fill", ["No fill", "Solid fill", "Gradient fill", "Picture or texture fill", "Pattern fill", "Slide background fill"], {
          "No fill": () => { void look("No Fill", "set_shape_fill", ["none"]); },
          "Solid fill": () => { void look("Solid Fill", "set_shape_fill", ["scheme accent1"]); },
        });
        colourField(b, "Color", "No Fill", (spec) => { void look("Shape Fill", "set_shape_fill", [spec]); });
        field(b, "Transparency");
      }),
      section("Line", true, (b) => {
        radios(b, "fp-line", ["No line", "Solid line", "Gradient line"], {
          "No line": () => { void look("No Line", "set_shape_outline", [0, "none"]); },
          "Solid line": () => { void look("Solid Line", "set_shape_outline", [0, "scheme accent1"]); },
        });
        colourField(b, "Color", "No Outline", (spec) => { void look("Shape Outline", "set_shape_outline", [0, spec]); });
        field(b, "Transparency");
        const width = h("div");
        field(width, "Width", "text", () => "", (v) => {
          const emu = parseLength(/^\s*[\d.]+\s*$/.test(v) ? `${v} pt` : v);
          if (emu == null || emu <= 0 || emu > 20116800) return false;
          void look("Outline Weight", "set_shape_outline", [1, String(emu)]);
          return true;
        });
        width.querySelector("input")?.setAttribute("placeholder", "pt");
        b.append(...width.childNodes);
        field(b, "Dash type");
        field(b, "Cap type");
        field(b, "Join type");
      }),
    );
  },
  effects: (body) => {
    const groups: [string, string[]][] = [
      ["Shadow", ["Presets", "Color", "Transparency", "Size", "Blur", "Angle", "Distance"]],
      ["Reflection", ["Presets", "Transparency", "Size", "Distance"]],
      ["Glow", ["Presets", "Color", "Size", "Transparency"]],
      ["Soft Edges", ["Presets", "Size"]],
      ["3-D Format", ["Top bevel", "Bottom bevel", "Depth", "Material"]],
      ["3-D Rotation", ["Presets", "X Rotation", "Y Rotation", "Z Rotation"]],
    ];
    for (const [name, fs] of groups) {
      body.appendChild(section(name, false, (b) => { for (const f of fs) field(b, f, f === "Color" ? "color" : "text"); }));
    }
  },
  size: (body) => {
    body.append(
      section("Size", true, (b) => {
        const size = (key: "cx" | "cy") => (v: string, s: ShapeBox): boolean => {
          const emu = parseLength(v);
          if (emu == null || emu < 0 || emu > 51206400) return false;
          if (s.flags & 8) { status("This shape's size is locked"); return true; }
          selection.place({ [key]: emu });
          return true;
        };
        field(b, "Height", "text", (s) => inches(s.cy), size("cy"));
        field(b, "Width", "text", (s) => inches(s.cx), size("cx"));
        field(b, "Rotation", "text", (s) => `${Math.round(((s.rot % 360) + 360) % 360)}°`, (v, s) => {
          const deg = parseFloat(String(v).replace("°", ""));
          if (!Number.isFinite(deg)) return false;
          if (s.flags & 16) { status("This shape's rotation is locked"); return true; }
          selection.place({ rot: ((deg % 360) + 360) % 360 });
          return true;
        });
        field(b, "Lock aspect ratio", "check");
      }),
      section("Position", true, (b) => {
        const pos = (key: "x" | "y") => (v: string, s: ShapeBox): boolean => {
          const emu = parseLength(v);
          if (emu == null || Math.abs(emu) > 51206400) return false;
          if (s.flags & 4) { status("This shape's position is locked"); return true; }
          selection.place({ [key]: emu });
          return true;
        };
        field(b, "Horizontal position", "text", (s) => inches(s.x), pos("x"));
        field(b, "Vertical position", "text", (s) => inches(s.y), pos("y"));
        field(b, "From", "text", () => "Top Left Corner");
      }),
      section("Text Box", false, (b) => {
        for (const f of ["Vertical alignment", "Text direction", "Autofit", "Left margin", "Right margin", "Top margin", "Bottom margin"]) field(b, f);
        field(b, "Wrap text in shape", "check");
      }),
      section("Alt Text", false, (b) => { field(b, "Description"); }),
    );
  },
  text: (body) => {
    body.append(
      section("Text Fill", true, (b) => { radios(b, "fp-tfill", ["No fill", "Solid fill", "Gradient fill"]); field(b, "Color", "color"); }),
      section("Text Outline", false, (b) => { radios(b, "fp-tline", ["No line", "Solid line", "Gradient line"]); field(b, "Color", "color"); field(b, "Width"); }),
    );
  },
};

function render(): void {
  if (!pane) return;
  const body = pane.querySelector<HTMLElement>(".fp-body");
  if (!body) return;
  body.textContent = "";
  fields = [];
  PAGES[page](body);
  for (const b of pane.querySelectorAll<HTMLElement>("[data-page]")) {
    const on = b.dataset.page === page || (b.dataset.page === "shape" && page !== "text");
    b.setAttribute("aria-selected", on ? "true" : "false");
  }
  const icons = pane.querySelector<HTMLElement>(".fp-icons");
  if (icons) icons.hidden = page === "text";
  refresh();
}

/// Fill the read-out fields from the selection; say so when there is none.
export function refresh(): void {
  if (!pane || !isOpen()) return;
  const s = selectedBox();
  const none = pane.querySelector<HTMLElement>(".fp-none");
  const body = pane.querySelector<HTMLElement>(".fp-body");
  if (none) none.hidden = !!s;
  if (body) body.hidden = !s;
  if (!s) return;
  for (const f of fields) {
    // A value being typed is not overwritten under the cursor.
    if (document.activeElement === f.input) continue;
    const v = f.read(s);
    if (f.input.value !== v) f.input.value = v;
  }
}

/// Format Shape's content, built into the pane host's body each time it opens.
function build(body: HTMLElement): void {
  pane = h("div", "fp-pane");
  const tabs = h("div", "fp-tabs");
  tabs.setAttribute("role", "tablist");
  for (const [id, label] of [["shape", "Shape Options"], ["text", "Text Options"]] as const) {
    const t = h("button", "fp-tab", label);
    t.type = "button";
    t.dataset.page = id;
    t.setAttribute("role", "tab");
    t.addEventListener("click", () => { page = id === "text" ? "text" : "fill"; render(); });
    tabs.appendChild(t);
  }
  const icons = h("div", "fp-icons");
  icons.setAttribute("role", "tablist");
  const iconDefs: [FormatPage, string, string][] = [
    ["fill", "color_fill", "Fill & Line"],
    ["effects", "square_shadow", "Effects"],
    ["size", "slide_size", "Size & Properties"],
  ];
  for (const [id, ic, label] of iconDefs) {
    const b = h("button", "fp-icon");
    b.type = "button";
    b.dataset.page = id;
    b.title = label;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-label", label);
    b.appendChild(icon(ic, 20));
    b.addEventListener("click", () => { page = id; render(); });
    icons.appendChild(b);
  }
  const none = h("p", "fp-none", "Select a shape on the slide to format it.");
  const content = h("div", "fp-body");
  pane.append(tabs, icons, none, content);
  body.appendChild(pane);
  render();
}

export function open(which: FormatPage = "fill"): void {
  page = which;
  host.open("format");
}

export function close(): void { host.close("format"); }

export const isOpen = (): boolean => host.isOpen("format");

export function registerPaneCommands(): void {
  host.registerPane("format", { title: "Format Shape", build, refresh: () => refresh(), closed: () => { pane = null; } });
  const has = (): boolean => !!state.deck && selection.hasSelection();
  register("format.shape-pane", { label: "Format Shape…", enabled: has, checked: () => isOpen() && page !== "size", run: () => (isOpen() && page !== "size" ? close() : open("fill")) });
  register("format.size-pane", { label: "Size and Position…", enabled: has, run: () => open("size") });
  register("format.text-pane", { label: "Format Text Effects…", enabled: has, run: () => open("text") });
  // The stage redraws the outline after every edit; follow it.
  const frame = elementOf(currentScope(), "slide-frame");
  if (frame) {
    const observer = new MutationObserver(() => refresh());
    observer.observe(frame, { subtree: true, childList: true, attributes: true, attributeFilter: ["style"] });
    editorSignal().addEventListener("abort", () => observer.disconnect(), { once: true });
  }
}
