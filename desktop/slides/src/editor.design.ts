// SPDX-License-Identifier: Apache-2.0

// Design commands: Themes, Variants, Slide Size and Format Background — dialogs via `slidesUiSlice`.

import { state, request, status, changed } from "./editor.core";
import { register } from "./commands";
import * as slides from "./editor.slides";
import * as selection from "./editor.selection";
import { openModal, closeModal, errorDialog } from "./editor.dialogs";

interface ThemeEntry {
  name: string;
  major: string;
  minor: string;
  variants: string[][];
}

const errMsg = (e: unknown): string => (e instanceof Error ? e.message : String(e));

const EMU_PER_INCH = 914400;
const MIN_INCHES = 1;
const MAX_INCHES = 56;
const SIZES: Record<"widescreen" | "standard", [number, number]> = {
  widescreen: [12192000, 6858000],
  standard: [9144000, 6858000],
};

let themes: ThemeEntry[] | null = null;
let current = 0;
let busy = false;

async function catalogue(): Promise<ThemeEntry[]> {
  if (themes) return themes;
  const r = (await request({ op: "themes" }, { priority: 9 })) as unknown as { themes: string[] };
  themes = r.themes.map((line) => {
    const [name, major, minor, variants] = line.split("|");
    return { name, major, minor, variants: variants.split(";").map((v) => v.split(",")) };
  });
  return themes;
}

async function edit(what: string, fn: string, args: unknown[], wide: boolean): Promise<void> {
  if (busy || !state.deck) return;
  busy = true;
  changed();
  try {
    const r = (await request({ op: "design", fn, args }, { priority: 9 })) as unknown as {
      value: boolean;
      undo: number[];
      size: [number, number];
    };
    selection.noteUndoState(r.undo);
    if (!r.value) { status(`${what}: nothing changed`); return; }
    if (wide || r.size[0] !== state.deck.width || r.size[1] !== state.deck.height) slides.redrawAll(r.size);
    else void slides.redrawSlide(state.current);
    status(what);
  } catch (e: unknown) {
    errorDialog(`Misty Slides could not finish: ${what.toLowerCase()}.`, errMsg(e));
  } finally {
    busy = false;
    changed();
  }
}

async function themesDialog(): Promise<void> {
  let list: ThemeEntry[];
  try { list = await catalogue(); } catch (e: unknown) { errorDialog("The themes could not be listed.", errMsg(e)); return; }
  openModal({
    kind: "themes",
    title: "Themes",
    subtitle: "A theme sets every master's colours and fonts. Undo takes it back.",
    cards: list.map((t, i) => ({
      label: t.name,
      font: t.major,
      colors: t.variants[0],
      onPick: () => {
        closeModal();
        current = i;
        void edit(`Theme: ${t.name}`, "design_apply_theme", [i, 0, false], true);
      },
    })),
  });
}

async function variantsDialog(): Promise<void> {
  let list: ThemeEntry[];
  try { list = await catalogue(); } catch (e: unknown) { errorDialog("The variants could not be listed.", errMsg(e)); return; }
  const t = list[current];
  openModal({
    kind: "themes",
    title: `Variants: ${t.name}`,
    subtitle: "A variant changes the colours only; the fonts stay.",
    cards: t.variants.map((v, j) => ({
      label: `${t.name} ${j + 1}`,
      font: t.major,
      colors: v,
      onPick: () => {
        closeModal();
        void edit(`Variant: ${t.name} ${j + 1}`, "design_apply_theme", [current, j, true], true);
      },
    })),
  });
}

function fitDialog(cx: number, cy: number, label: string): void {
  if (!state.deck) return;
  if (cx === state.deck.width && cy === state.deck.height) { status("The slides are that size already"); return; }
  openModal({
    kind: "confirm",
    title: "Slide Size",
    text: "You are scaling to a new slide size. Do you want to maximize the size of your content, or scale it down to make sure it fits on the new slide?",
    actions: [
      { label: "Maximize", onClick: () => { closeModal(); void edit(`Slide Size: ${label}`, "design_slide_size", [cx, cy, 1], true); } },
      { label: "Ensure Fit", primary: true, onClick: () => { closeModal(); void edit(`Slide Size: ${label}`, "design_slide_size", [cx, cy, 0], true); } },
    ],
  });
}

function customSizeDialog(): void {
  const deck = state.deck;
  if (!deck) return;
  openModal({
    kind: "customSize",
    widthIn: deck.width / EMU_PER_INCH,
    heightIn: deck.height / EMU_PER_INCH,
    min: MIN_INCHES,
    max: MAX_INCHES,
    onSubmit: (w, h) => {
      closeModal();
      fitDialog(Math.round(w * EMU_PER_INCH), Math.round(h * EMU_PER_INCH), "Custom");
    },
  });
}

function backgroundDialog(): void {
  openModal({
    kind: "background",
    onApply: (mode, c1, c2, angle, all) => {
      closeModal();
      if (mode === "reset") {
        void edit("Reset Background", "design_background", [state.current, 2, 0, 0, 0], false);
        return;
      }
      const index = all ? -1 : state.current;
      const label = all ? "Background: all slides" : `Background: slide ${state.current + 1}`;
      void edit(label, "design_background", [index, mode === "gradient" ? 1 : 0, c1, c2, angle], index < 0);
    },
  });
}

export function registerDesignCommands(): void {
  const can = () => !!state.deck && !busy && !slides.showing();
  register("design.themes", {
    label: "Themes",
    enabled: can,
    run: () => { void themesDialog(); },
    pick: async (name: string) => {
      let list: ThemeEntry[];
      try { list = await catalogue(); } catch (e: unknown) { errorDialog("The themes could not be listed.", errMsg(e)); return; }
      const i = list.findIndex((t) => t.name === name);
      if (i < 0) { void themesDialog(); return; }
      current = i;
      void edit(`Theme: ${name}`, "design_apply_theme", [i, 0, false], true);
    },
  });
  register("design.variants", { label: "Variants", enabled: can, run: () => { void variantsDialog(); } });
  register("design.slide-size", { label: "Slide Size", enabled: can, run: customSizeDialog });
  register("design.slide-size.standard", {
    label: "Standard (4:3)",
    enabled: can,
    checked: () => !!state.deck && state.deck.width === SIZES.standard[0] && state.deck.height === SIZES.standard[1],
    run: () => fitDialog(...SIZES.standard, "Standard (4:3)"),
  });
  register("design.slide-size.widescreen", {
    label: "Widescreen (16:9)",
    enabled: can,
    checked: () => !!state.deck && state.deck.width === SIZES.widescreen[0] && state.deck.height === SIZES.widescreen[1],
    run: () => fitDialog(...SIZES.widescreen, "Widescreen (16:9)"),
  });
  register("design.slide-size.custom", { label: "Custom Slide Size…", enabled: can, run: customSizeDialog });
  register("design.format-background", { label: "Format Background", enabled: can, run: backgroundDialog });
}
