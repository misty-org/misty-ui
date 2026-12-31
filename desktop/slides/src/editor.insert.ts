// SPDX-License-Identifier: Apache-2.0

// Insert commands: Symbol, WordArt, Link (Ctrl+K), Header & Footer — dialogs via `slidesUiSlice`.

import { register } from "./commands";
import { state, request } from "./editor.core";
import { openModal, closeModal, errorDialog } from "./editor.dialogs";
import * as selection from "./editor.selection";
import * as slides from "./editor.slides";
import * as text from "./editor.text";

const errMsg = (e: unknown): string => (e instanceof Error ? e.message : String(e));

const SYMBOLS = [
  0x00a9, 0x00ae, 0x2122, 0x00b0, 0x00b1, 0x00d7, 0x00f7, 0x2260, 0x2264, 0x2265, 0x2248, 0x221e,
  0x221a, 0x2211, 0x220f, 0x222b, 0x2202, 0x2206, 0x03c0, 0x00b5, 0x2030, 0x00bd, 0x00bc, 0x00be,
  0x20ac, 0x00a3, 0x00a5, 0x00a2, 0x20b9, 0x00a7, 0x00b6, 0x2022, 0x2026, 0x2013, 0x2014, 0x2018,
  0x2019, 0x201c, 0x201d, 0x00ab, 0x00bb, 0x2190, 0x2192, 0x2191, 0x2193, 0x2194, 0x21d2, 0x21d4,
  0x2605, 0x2606, 0x2713, 0x2717, 0x2660, 0x2663, 0x2665, 0x2666, 0x03b1, 0x03b2, 0x03b3, 0x03b4,
  0x03b8, 0x03bb, 0x03c3, 0x03c6, 0x03c9, 0x03a9, 0x2200, 0x2203, 0x2208, 0x2229, 0x222a, 0x2234,
];

async function insertSymbol(ch: string): Promise<void> {
  if (text.editing()) { text.pasteText(ch); return; }
  const deck = state.deck;
  if (!deck) return;
  const index = state.current;
  try {
    const W = deck.width, H = deck.height;
    const box = [W * 0.45, H * 0.44, W * 0.1, H * 0.12].map(Math.round);
    const r = (await request({ op: "build", fn: "insert_shape", args: [index, 0, ...box] }, { priority: 9 })) as unknown as { value: number };
    const node = r.value;
    selection.selectNode(node);
    await slides.redrawSlide(index);
    await selection.refresh();
    const s = selection.selectedShape();
    if (!s || s.node !== node) return;
    const t = (await request({ op: "text", fn: "text_insert", args: [s.part, node, 0, ch, false] }, { priority: 9 })) as unknown as { undo?: number[] };
    if (t.undo) selection.noteUndoState(t.undo);
    await slides.redrawSlide(index);
  } catch (e: unknown) {
    errorDialog("Misty Slides could not insert the symbol.", errMsg(e));
  }
}

function symbolDialog(): void {
  openModal({
    kind: "symbol",
    symbols: SYMBOLS,
    onPick: (ch) => { closeModal(); void insertSymbol(ch); },
  });
}

async function wordartDialog(): Promise<void> {
  let names: string[] = [];
  try {
    const r = (await request({ op: "build", fn: "wordart_styles", args: [] }, { priority: 9 })) as unknown as { value: string[] };
    names = r.value;
  } catch (e: unknown) { errorDialog("Misty Slides could not list the WordArt styles.", errMsg(e)); return; }
  openModal({
    kind: "choices",
    title: "WordArt",
    items: names.map((name, i) => ({
      label: name,
      onPick: () => { closeModal(); void insertWordArt(i); },
    })),
  });
}

async function insertWordArt(style: number): Promise<void> {
  const deck = state.deck;
  if (!deck) return;
  const index = state.current;
  try {
    const W = deck.width, H = deck.height;
    const box = [W * 0.15, H * 0.4, W * 0.7, H * 0.2].map(Math.round);
    const r = (await request({ op: "build", fn: "insert_wordart", args: [index, style, ...box] }, { priority: 9 })) as unknown as { value: number; undo?: number[] };
    if (r.undo) selection.noteUndoState(r.undo);
    selection.selectNode(r.value);
    await slides.redrawSlide(index);
    await selection.refresh();
  } catch (e: unknown) {
    errorDialog("Misty Slides could not insert the WordArt.", errMsg(e));
  }
}

const oneShape = (): boolean => !!state.deck && selection.selectedNodes().length === 1 && selection.selectedNode() != null && !text.editing();

async function linkDialog(): Promise<void> {
  const node = selection.selectedNode();
  if (node == null) return;
  const index = state.current;
  let now: string | null = null;
  try {
    const r = (await request({ op: "build", fn: "shape_link", args: [index, node] }, { priority: 9 })) as unknown as { value?: string | null };
    now = r.value ?? null;
  } catch { now = null; }
  openModal({
    kind: "link",
    currentUrl: now,
    onSave: async (url) => {
      try {
        const r = (await request({ op: "build", fn: "set_shape_link", args: [index, node, url] }, { priority: 9 })) as unknown as { undo?: number[] };
        if (r.undo) selection.noteUndoState(r.undo);
        closeModal();
        return null;
      } catch {
        return "Use a web address (https://…) or a mail address (mailto:…), without spaces.";
      }
    },
    onRemove: now
      ? async () => {
          try {
            const r = (await request({ op: "build", fn: "set_shape_link", args: [index, node, ""] }, { priority: 9 })) as unknown as { undo?: number[] };
            if (r.undo) selection.noteUndoState(r.undo);
            closeModal();
          } catch (e: unknown) {
            errorDialog("Misty Slides could not remove the link.", errMsg(e));
          }
        }
      : undefined,
  });
}

export function onKey(e: KeyboardEvent): boolean {
  const mod = e.ctrlKey || e.metaKey;
  if (!mod || e.altKey || e.shiftKey || (e.key !== "k" && e.key !== "K") || !oneShape()) return false;
  e.preventDefault();
  void linkDialog();
  return true;
}

function headerFooterDialog(): void {
  openModal({
    kind: "headerFooter",
    onApply: ({ date, footer, slideNumber, hideOnTitle, all }) => {
      closeModal();
      const deck = state.deck;
      if (!deck) return;
      void (async () => {
        try {
          const r = (await request({
            op: "build",
            fn: "header_footer",
            args: [state.current, all, date, footer, slideNumber, hideOnTitle],
          }, { priority: 9 })) as unknown as { undo?: number[] };
          if (r.undo) selection.noteUndoState(r.undo);
          if (all) for (let i = 0; i < deck.count; i++) void slides.redrawSlide(i);
          else await slides.redrawSlide(state.current);
          await selection.refresh();
        } catch (e: unknown) {
          errorDialog("Misty Slides could not set the header and footer.", errMsg(e));
        }
      })();
    },
  });
}

export function init(): void {
  register("insert.header-footer", { label: "Header & Footer", enabled: () => !!state.deck && state.deck.count > 0, run: headerFooterDialog });
  register("insert.link", { label: "Link", shortcut: "Ctrl+K", enabled: oneShape, run: () => { void linkDialog(); } });
  register("insert.wordart", { label: "WordArt", enabled: () => !!state.deck && state.deck.count > 0, run: () => { void wordartDialog(); } });
  register("insert.symbol", { label: "Symbol", enabled: () => !!state.deck && state.deck.count > 0, run: symbolDialog });
}
