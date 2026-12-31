// SPDX-License-Identifier: Apache-2.0

// Font and Paragraph commands, popovers, and the Font dialog — backed by `slidesUiSlice`.

import { state, request, status } from "./editor.core";
import { register } from "./commands";
import { queueSync } from "./chromeBridge";
import * as slides from "./editor.slides";
import * as selection from "./editor.selection";
import * as text from "./editor.text";
import { palette } from "./editor.shapes";
import { errorDialog, openModal, closeModal } from "./editor.dialogs";
import { editorSignal } from "./domRoot";
import { setSlidesUi, type ComboOption } from "./slidesUiStore";

interface FontEntry {
  n: string;
  f: string;
  k: string;
}

interface FontCatalogue {
  list: FontEntry[];
  stacks: string[];
}

const errMsg = (e: unknown): string => (e instanceof Error ? e.message : String(e));

const SIZE_LADDER = [8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 48, 54, 60, 66, 72, 80, 88, 96];

export const HIGHLIGHTS: readonly [string, string][] = [
  ["FFFF00", "Yellow"], ["00FF00", "Bright Green"], ["00FFFF", "Turquoise"], ["FF00FF", "Pink"], ["0000FF", "Blue"],
  ["FF0000", "Red"], ["000080", "Dark Blue"], ["008080", "Teal"], ["008000", "Green"], ["800080", "Violet"],
  ["800000", "Dark Red"], ["808000", "Dark Yellow"], ["808080", "Gray 50%"], ["C0C0C0", "Gray 25%"], ["000000", "Black"],
];

export const FONT_UNDERLINES: readonly [string, string][] = [
  ["none", "(none)"], ["words", "Words only"], ["sng", "Single"], ["dbl", "Double"], ["heavy", "Heavy"],
  ["dotted", "Dotted"], ["dottedHeavy", "Dotted heavy"], ["dash", "Dash"], ["dashHeavy", "Dash heavy"], ["dashLong", "Long dash"],
  ["dashLongHeavy", "Long dash heavy"], ["dotDash", "Dot dash"], ["dotDashHeavy", "Dot dash heavy"], ["dotDotDash", "Dot dot dash"],
  ["dotDotDashHeavy", "Dot dot dash heavy"], ["wavy", "Wavy"], ["wavyHeavy", "Wavy heavy"], ["wavyDbl", "Wavy double"],
];

const kindNote: Record<string, string> = {
  exact: "",
  metric: " — renders as %s (metric-compatible)",
  generic: " — renders as %s (closest match)",
};

let shown: string[] | null = null;
let shownKey = "";

function current(): string[] | null {
  if (text.editing()) return text.caretRunState();
  return selection.hasSelection() ? shown : null;
}

const textShapes = () => (text.editing() ? [] : selection.selectedShapes().filter((s) => s.part != null));
const canFormat = (): boolean => !!state.deck && (text.editing() || textShapes().length > 0);

async function readShown(): Promise<void> {
  const s = textShapes().at(-1);
  const key = s ? `${state.current}:${s.node}` : "";
  if (key === shownKey) return;
  shownKey = key;
  if (!s) { shown = null; queueSync(); return; }
  try {
    const r = (await request({ op: "text", fn: "text_run_state", args: [s.part, s.node, 1] }, { priority: 7 })) as unknown as { value: string[] | null };
    shown = r.value;
  } catch { shown = null; }
  queueSync();
}

async function apply(
  fn: string,
  args: unknown[],
  label: string,
  { whole = false }: { whole?: boolean } = {},
): Promise<void> {
  if (text.editing()) {
    await text.formatSelection(async (part: number, node: number, start: number, end: number) => {
      const r = (await request({ op: "text", fn, args: [part, node, start, end, ...args] }, { priority: 8 })) as unknown as { value: boolean; undo: number[] };
      selection.noteUndoState(r.undo);
      return r.value;
    }, whole);
    status(label);
    return;
  }
  const shapes = textShapes();
  if (!shapes.length) return;
  const index = state.current;
  let any = false;
  try {
    for (const s of shapes) {
      const lenRes = (await request({ op: "text", fn: "text_length", args: [s.part, s.node] }, { priority: 8 })) as unknown as { value: number };
      const n = lenRes.value;
      if (!n && fn !== "text_set_paragraphs") continue;
      const r = (await request({ op: "text", fn, args: [s.part, s.node, 0, n, ...args] }, { priority: 8 })) as unknown as { value: boolean; undo: number[] };
      selection.noteUndoState(r.undo);
      any = any || r.value;
    }
  } catch (e: unknown) {
    errorDialog(`Misty Slides could not apply ${label.toLowerCase()}.`, errMsg(e));
  }
  shownKey = "";
  if (any) { await slides.redrawSlide(index); status(label); } else status(`${label}: nothing changed`);
  void readShown();
}

const setRun = (what: number, value: string, label: string) => apply("text_set_run", [what, value], label);

let fonts: FontCatalogue | null = null;

async function fontList(): Promise<FontCatalogue> {
  if (fonts) return fonts;
  const r = (await request({ op: "fonts" }, { priority: 9 })) as unknown as {
    list: FontEntry[];
    stacks: string[];
    faces?: Record<string, ArrayBuffer>;
  };
  if (typeof FontFace !== "undefined") {
    for (const [family, bytes] of Object.entries(r.faces || {})) {
      try {
        const face = new FontFace(family, bytes, { weight: "400", style: "normal", display: "swap" });
        document.fonts.add(face);
        face.load().catch(() => {});
      } catch { /* fallback */ }
    }
  }
  fonts = { list: r.list, stacks: r.stacks };
  return fonts;
}

async function fontPicker(): Promise<void> {
  if (!canFormat()) return;
  let f: FontCatalogue;
  try { f = await fontList(); } catch (e: unknown) { errorDialog("The fonts could not be listed.", errMsg(e)); return; }
  const options: ComboOption[] = f.list.map((x, i) => ({
    v: x.n,
    label: x.n,
    font: f.stacks[i],
    title: x.n + (kindNote[x.k] || "").replace("%s", x.f),
  }));
  setSlidesUi({
    popover: {
      kind: "combo",
      title: "Font",
      options,
      current: current()?.[0] || "",
      onPick: (v) => { setSlidesUi({ popover: null }); void setRun(0, v, `Font: ${v}`); },
    },
  });
}

function sizePicker(): void {
  if (!canFormat()) return;
  const options: ComboOption[] = SIZE_LADDER.map((n) => ({ v: String(n), label: String(n) }));
  setSlidesUi({
    popover: {
      kind: "combo",
      title: "Font Size",
      options,
      current: current()?.[1] || "",
      onPick: (v) => {
        setSlidesUi({ popover: null });
        const n = parseFloat(v);
        if (!Number.isFinite(n) || n < 1 || n > 4000) { status("Enter a size from 1 to 4000 points."); return; }
        void setRun(1, String(n), `Font Size: ${n}`);
      },
    },
  });
}

async function fontColour(): Promise<void> {
  if (!canFormat()) return;
  const colours = await palette();
  setSlidesUi({
    popover: {
      kind: "color",
      title: "Font Color",
      colours,
      noneLabel: "Automatic",
      onPick: (spec) => { setSlidesUi({ popover: null }); void setRun(2, spec === "none" ? "" : spec, "Font Color"); },
    },
  });
}

function highlight(): void {
  if (!canFormat()) return;
  setSlidesUi({
    popover: {
      kind: "highlight",
      onPick: (spec) => { setSlidesUi({ popover: null }); void setRun(3, spec, "Text Highlight Color"); },
    },
  });
}

export const BULLET_STYLES: readonly [string, string, string][] = [
  ["round", "•", "Filled Round Bullets"], ["hollow", "o", "Hollow Round Bullets"],
  ["square", "§", "Filled Square Bullets"], ["hollow-square", "q", "Hollow Square Bullets"],
  ["star", "v", "Star Bullets"], ["arrow", "Ø", "Arrow Bullets"], ["check", "ü", "Checkmark Bullets"],
];
export const NUMBER_STYLES: readonly [string, string][] = [
  ["arabicPeriod", "1. 2. 3."], ["arabicParenR", "1) 2) 3)"], ["romanUcPeriod", "I. II. III."],
  ["alphaUcPeriod", "A. B. C."], ["alphaLcParenR", "a) b) c)"], ["alphaLcPeriod", "a. b. c."], ["romanLcPeriod", "i. ii. iii."],
];
export const LINE_SPACINGS: readonly string[] = ["1.0", "1.5", "2.0", "2.5", "3.0"];

export const listLevel = (way: "up" | "down") =>
  apply("text_set_paragraphs", [3, way], way === "up" ? "Increase List Level" : "Decrease List Level", { whole: true });

function registerLists(): void {
  const para = (args: unknown[], label: string) => () => { void apply("text_set_paragraphs", args, label, { whole: true }); };
  register("para.bullets.none", { label: "None", enabled: canFormat, checked: () => canFormat() && !current()?.[4], run: para([1, "off"], "Bullets: None") });
  for (const [name, ch, label] of BULLET_STYLES) {
    register(`para.bullets.${name}`, { label, enabled: canFormat, checked: () => canFormat() && current()?.[4] === `c:${ch}`, run: para([1, name], label) });
  }
  register("para.numbering", {
    label: "Numbering",
    enabled: canFormat,
    checked: () => canFormat() && !!current()?.[4]?.startsWith("n:"),
    run: para([2, "toggle"], "Numbering"),
  });
  register("para.numbering.none", { label: "None", enabled: canFormat, checked: () => canFormat() && !current()?.[4], run: para([2, "off"], "Numbering: None") });
  for (const [scheme, label] of NUMBER_STYLES) {
    register(`para.numbering.${scheme}`, { label, enabled: canFormat, checked: () => canFormat() && current()?.[4] === `n:${scheme}`, run: para([2, scheme], `Numbering: ${label}`) });
  }
  register("para.indent-more", { label: "Increase List Level", shortcut: "Tab", enabled: canFormat, run: () => { void listLevel("up"); } });
  register("para.indent-less", { label: "Decrease List Level", shortcut: "Shift+Tab", enabled: canFormat, run: () => { void listLevel("down"); } });
  for (const v of LINE_SPACINGS) {
    register(`para.line-spacing.${v}`, {
      label: v,
      enabled: canFormat,
      checked: () => {
        const c = current();
        return canFormat() && !!c?.[6] && Number(c[6]) === Number(v);
      },
      run: para([4, v], `Line Spacing: ${v}`),
    });
  }
}

async function fontDialog(startOn: "Font" | "Character Spacing" = "Font"): Promise<void> {
  if (!canFormat()) return;
  const cur = current() || [];
  const initial = {
    font: cur[0] || "",
    size: cur[1] || "",
    style: `${cur[7] === "1" ? "b" : ""}${cur[8] === "1" ? "i" : ""}`,
    underline: cur[9] || "none",
    strike: cur[10] || "none",
    baseline: Number(cur[11] || 0),
    spacing: cur[12] ? Number(cur[12]) : 0,
  };
  let families: string[] = [];
  try { families = (await fontList()).list.map((x) => x.n); } catch { /* typed names still apply */ }
  openModal({
    kind: "font",
    startTab: startOn,
    initial,
    families,
    onApply: (fields) => {
      closeModal();
      if (fields.length) void apply("text_set_font", [fields], "Font");
    },
  });
}

export function init(): void {
  register("font.name", {
    label: "Font",
    enabled: canFormat,
    run: () => { void fontPicker(); },
    value: () => (canFormat() ? current()?.[0] || "" : ""),
  });
  register("font.size", {
    label: "Font Size",
    enabled: canFormat,
    run: sizePicker,
    value: () => (canFormat() ? current()?.[1] || "" : ""),
  });
  register("font.increase", { label: "Increase Font Size", shortcut: "Ctrl+Shift+>", enabled: canFormat, run: () => { void apply("text_grow", [true], "Increase Font Size"); } });
  register("font.decrease", { label: "Decrease Font Size", shortcut: "Ctrl+Shift+<", enabled: canFormat, run: () => { void apply("text_grow", [false], "Decrease Font Size"); } });
  register("font.color", { label: "Font Color", enabled: canFormat, run: () => { void fontColour(); } });
  const bit = (b: number) => () => !!(text.caretFormatBits() & b);
  register("font.strike", { label: "Strikethrough", enabled: canFormat, checked: bit(8), run: () => { void apply("text_toggle", [3], "Strikethrough"); } });
  register("font.superscript", { label: "Superscript", shortcut: "Ctrl+Shift+=", enabled: canFormat, checked: bit(16), run: () => { void apply("text_toggle", [4], "Superscript"); } });
  register("font.subscript", { label: "Subscript", shortcut: "Ctrl+=", enabled: canFormat, checked: bit(32), run: () => { void apply("text_toggle", [5], "Subscript"); } });
  register("font.clear", { label: "Clear All Formatting", shortcut: "Ctrl+Space", enabled: canFormat, run: () => { void setRun(5, "", "Clear All Formatting"); } });
  for (const [mode, label] of [
    ["sentence", "Sentence case."],
    ["lower", "lowercase"],
    ["upper", "UPPERCASE"],
    ["title", "Capitalize Each Word"],
    ["toggle", "tOGGLE cASE"],
  ] as const) {
    register(`font.case.${mode}`, { label, enabled: canFormat, run: () => { void apply("text_change_case", [mode], "Change Case"); } });
  }
  for (const [id, label, pts] of [
    ["very-tight", "Very Tight", "-3"],
    ["tight", "Tight", "-1.5"],
    ["normal", "Normal", ""],
    ["loose", "Loose", "3"],
    ["very-loose", "Very Loose", "6"],
  ] as const) {
    register(`font.spacing.${id}`, { label, enabled: canFormat, run: () => { void setRun(4, pts, `Character Spacing: ${label}`); } });
  }
  register("font.spacing.more", { label: "More Spacing…", enabled: canFormat, run: () => { void fontDialog("Character Spacing"); } });
  register("font.dialog", { label: "Font…", shortcut: "Ctrl+Shift+F", enabled: canFormat, run: () => { void fontDialog("Font"); } });
  register("font.highlight", { label: "Text Highlight Color", enabled: canFormat, run: highlight });
  for (const [id, token, label, key] of [
    ["para.left", "l", "Align Left", "Ctrl+L"],
    ["para.center", "ctr", "Center", "Ctrl+E"],
    ["para.right", "r", "Align Right", "Ctrl+R"],
    ["para.justify", "just", "Justify", "Ctrl+J"],
  ] as const) {
    register(id, {
      label,
      shortcut: key,
      enabled: canFormat,
      checked: () => canFormat() && current()?.[2] === token,
      run: () => { void apply("text_set_paragraphs", [0, token], label, { whole: true }); },
    });
  }
  register("para.bullets", {
    label: "Bullets",
    enabled: canFormat,
    checked: () => canFormat() && current()?.[3] === "1",
    run: () => { void apply("text_set_paragraphs", [1, "toggle"], "Bullets", { whole: true }); },
  });
  registerLists();
  document.addEventListener("misty-slides-changed", () => { void readShown(); }, { signal: editorSignal() });
}
