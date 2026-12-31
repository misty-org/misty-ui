// SPDX-License-Identifier: Apache-2.0

// Columns layout helpers, commands, keyboard shortcuts, and active-column highlight.
// UI controls render in React via ColumnViews.tsx (ReactNodeViewRenderer).
import { Extension, type Editor } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { yUndoPluginKey } from "@tiptap/y-tiptap";
import { toast } from "../lib/store";

const ownStep = (state: EditorState) => yUndoPluginKey.getState(state)?.undoManager?.stopCapturing();

export const MIN_COLUMNS = 2;
export const MAX_COLUMNS = 4;
const MIN_PCT = 15;

/** Column widths in percent (sum 100). */
export function widthsOf(node: PMNode): number[] {
  const n = node.childCount;
  const raw = String(node.attrs.widths ?? "")
    .split(",")
    .map((x) => Number(x))
    .filter((x) => Number.isFinite(x) && x > 0);
  if (raw.length !== n) return Array.from({ length: n }, () => 100 / n);
  const sum = raw.reduce((a, b) => a + b, 0);
  return raw.map((x) => (x / sum) * 100);
}

export const widthsAttr = (w: number[]): string | null =>
  w.every((x) => Math.abs(x - 100 / w.length) < 0.5) ? null : w.map((x) => Math.round(x)).join(",");

/** CSS for the columns grid. */
export function gridTemplate(widths: string | null | undefined): string | undefined {
  const w = String(widths ?? "")
    .split(",")
    .map(Number)
    .filter((x) => x > 0);
  return w.length >= MIN_COLUMNS ? w.map((x) => `minmax(0,${x}fr)`).join(" ") : undefined;
}

/**
 * Moves the boundary after column `i` to `pct` (of the row), snapped to quarters. Returns the
 * new widths, or null when a column would get narrower than {@link MIN_PCT}.
 */
export function moveBoundary(widths: number[], i: number, pct: number): number[] | null {
  const start = widths.slice(0, i).reduce((a, b) => a + b, 0);
  const end = start + widths[i] + widths[i + 1];
  const p = Math.round(pct / 25) * 25;
  if (p < start + MIN_PCT - 0.01 || p > end - MIN_PCT + 0.01) return null;
  const next = widths.slice();
  next[i] = p - start;
  next[i + 1] = end - p;
  return next;
}

/** The next quarter boundary left (-1) or right (+1) of the current one. */
export function stepBoundary(widths: number[], i: number, dir: -1 | 1): number[] | null {
  const at = widths.slice(0, i + 1).reduce((a, b) => a + b, 0);
  for (let q = dir > 0 ? Math.floor(at / 25 + 1e-6) + 1 : Math.ceil(at / 25 - 1e-6) - 1; q > 0 && q < 4; q += dir) {
    const r = moveBoundary(widths, i, q * 25);
    if (r) return r;
  }
  return null;
}

/** Inserts an empty column at `index` (equal widths again) and puts the caret in it. */
export function addColumn(view: EditorView, pos: number, index: number): boolean {
  const node = view.state.doc.nodeAt(pos);
  if (!node || node.type.name !== "columns" || node.childCount >= MAX_COLUMNS) return false;
  const s = view.state.schema;
  let at = pos + 1;
  for (let k = 0; k < index; k++) at += node.child(k).nodeSize;
  ownStep(view.state);
  const hasTitles = node.child(0).attrs.title != null;
  const col = s.nodes.column.create(hasTitles ? { title: "" } : null, s.nodes.paragraph.create());
  const tr = view.state.tr.insert(at, col);
  tr.setNodeMarkup(pos, undefined, { ...node.attrs, widths: null });
  tr.setSelection(TextSelection.create(tr.doc, at + 2));
  view.dispatch(tr.scrollIntoView());
  view.focus();
  return true;
}

/** Removes column `index`; with two columns the other one's blocks replace the layout. */
export function removeColumn(view: EditorView, pos: number, index: number): boolean {
  const node = view.state.doc.nodeAt(pos);
  if (!node || node.type.name !== "columns") return false;
  let at = pos + 1;
  for (let k = 0; k < index; k++) at += node.child(k).nodeSize;
  const col = node.child(index);
  ownStep(view.state);
  const tr = view.state.tr;
  if (node.childCount <= MIN_COLUMNS) {
    const keep = node.child(index === 0 ? 1 : 0);
    tr.replaceWith(pos, pos + node.nodeSize, keep.content);
    tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(pos + 1, tr.doc.content.size))));
  } else {
    tr.delete(at, at + col.nodeSize);
    const w = widthsOf(node);
    w.splice(index, 1);
    tr.setNodeMarkup(pos, undefined, {
      ...node.attrs,
      widths: widthsAttr(w.map((x) => (x / w.reduce((a, b) => a + b, 0)) * 100)),
    });
    tr.setSelection(TextSelection.near(tr.doc.resolve(Math.max(pos + 1, Math.min(at, tr.doc.content.size - 1))), -1));
  }
  view.dispatch(tr.scrollIntoView());
  view.focus();
  return true;
}

/** Adds (or removes) the optional title line of every column in the layout. */
export function setColumnTitles(editor: Editor, pos: number, on: boolean) {
  const node = editor.state.doc.nodeAt(pos);
  if (!node || node.type.name !== "columns") return;
  ownStep(editor.state);
  const tr = editor.state.tr;
  let at = pos + 1;
  node.forEach((c) => {
    tr.setNodeMarkup(at, undefined, { ...c.attrs, title: on ? (c.attrs.title ?? "") : null });
    at += c.nodeSize;
  });
  editor.view.dispatch(tr);
}

const isEmptyColumn = (c: PMNode) =>
  c.childCount === 1 && c.firstChild!.type.name === "paragraph" && c.firstChild!.content.size === 0;

function activeColumn(state: EditorState): { pos: number; node: PMNode } | null {
  const $f = state.selection.$from;
  for (let d = $f.depth; d > 0; d--) {
    if ($f.node(d).type.name === "column") return { pos: $f.before(d), node: $f.node(d) };
  }
  return null;
}

const key = new PluginKey<DecorationSet>("mistyCanvasColumns");

export const ColumnTools = Extension.create({
  name: "columnTools",
  priority: 1000,
  addKeyboardShortcuts() {
    return {
      Backspace: ({ editor }) => {
        const { state, view } = editor;
        const sel = state.selection;
        if (!sel.empty || sel.$from.parentOffset !== 0) return false;
        const col = activeColumn(state);
        if (!col || !isEmptyColumn(col.node)) return false;
        const $c = state.doc.resolve(col.pos);
        const layoutPos = $c.before($c.depth);
        const index = $c.index($c.depth);
        if (!removeColumn(view, layoutPos, index)) return false;
        toast("Column removed", { icon: "columns-2", action: { label: "Undo", run: () => editor.commands.undo() } });
        return true;
      },
    };
  },
  addProseMirrorPlugins() {
    const build = (state: EditorState): DecorationSet => {
      const decos: Decoration[] = [];
      const active = activeColumn(state);
      if (active) {
        decos.push(Decoration.node(active.pos, active.pos + active.node.nodeSize, { class: "col-active" }));
      }
      return DecorationSet.create(state.doc, decos);
    };
    return [
      new Plugin<DecorationSet>({
        key,
        state: {
          init: (_c, state) => build(state),
          apply: (tr: Transaction, old, _o, state) =>
            tr.docChanged || tr.selectionSet || tr.getMeta(key) ? build(state) : old.map(tr.mapping, tr.doc),
        },
        props: { decorations: (state) => key.getState(state) },
      }),
    ];
  },
});
