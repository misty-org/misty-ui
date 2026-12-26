// What the keyboard and a click on a block's mark do on a page, and how picked, empty and
// linked-to rows show.
import { Extension, type Editor } from "@tiptap/core";
import { Fragment, type Node as PMNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, TextSelection, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { openLinkEditor } from "../canvas/editor/editor/linkstate";
import { createStore } from "../canvas/editor/lib/store";
import {
  blank,
  caretNear,
  chosen,
  duplicateRows,
  findRow,
  isBlankRow,
  lift,
  nest,
  parentRow,
  picks,
  pickRows,
  removeRows,
  rowAbove,
  rowAfter,
  rowAt,
  rowBefore,
  rowBelow,
  rowsIn,
  slideRows,
  type Pick,
} from "./rows";
import type { LineAttrs } from "./schema";

/** What a reader folded or unfolded, on their own screen only. */
const folds = new PluginKey<DecorationSet>("pageFolds");
/** The callout whose emoji was clicked, for the picker. */
export const calloutPick = createStore<{ pos: number; rect: DOMRect } | null>(null);
const flashKey = new PluginKey<DecorationSet>("pageFlash");

/** Scrolls to the block someone linked to and marks it for a moment. False when it is gone. */
export function showRow(editor: Editor, id: string): boolean {
  const row = findRow(editor.state.doc, id);
  if (!row) return false;
  // A block inside closed toggles shows only once they are open.
  const tr = editor.state.tr;
  for (let up = parentRow(tr.doc, row.pos); up; up = parentRow(tr.doc, up.pos)) {
    const lead = up.node.child(0);
    if (lead.type.name === "line" && lead.attrs.kind === "toggle" && !lead.attrs.open) {
      tr.setNodeMarkup(up.pos + 1, undefined, { ...lead.attrs, open: true });
    }
  }
  tr.setMeta("addToHistory", false);
  editor.view.dispatch(tr.setMeta(flashKey, { from: row.pos, to: row.pos + row.node.nodeSize }));
  const dom = editor.view.nodeDOM(row.pos);
  if (dom instanceof HTMLElement) dom.scrollIntoView?.({ behavior: "smooth", block: "center" });
  setTimeout(() => {
    if (!editor.isDestroyed) editor.view.dispatch(editor.state.tr.setMeta(flashKey, null));
  }, 1900);
  return true;
}

export const Keys = Extension.create({
  name: "pageKeys",
  priority: 1000,
  addKeyboardShortcuts() {
    const editor = this.editor;
    const go = (tr: Transaction) => {
      editor.view.dispatch(tr.scrollIntoView());
      return true;
    };
    /** The line the caret is in, or null inside a table, a code block or anything else. */
    const line = () => {
      const { $from } = editor.state.selection;
      if ($from.parent.type.name !== "line") return null;
      const row = rowAt($from);
      return row && { row, $from, attrs: $from.parent.attrs as LineAttrs };
    };
    const shift = (step: typeof nest) => {
      const { state } = editor;
      const range = chosen(state);
      if (!range) return false;
      const pick = picks.getState(state);
      const tr = state.tr;
      const at = step(tr, range);
      if (at === null) return true;
      if (!pick) return go(caretNear(tr, at + state.selection.from - range.from));
      const next = { from: at, to: at + (range.to - range.from) };
      tr.setSelection(
        TextSelection.between(tr.doc.resolve(next.from + 1), tr.doc.resolve(next.to - 1)),
      );
      return go(tr.setMeta(picks, next));
    };
    const step = (dir: -1 | 1, more: boolean) => () => {
      const pick = picks.getState(editor.state);
      if (!pick) return false;
      const { doc } = editor.state;
      const beside = dir < 0 ? rowBefore(doc, pick.from) : rowAfter(doc, pick.to);
      if (beside && more) {
        pickRows(editor, {
          from: Math.min(pick.from, beside.pos),
          to: Math.max(pick.to, beside.pos + beside.node.nodeSize),
        });
        return true;
      }
      const only = rowsIn(doc, pick)[dir < 0 ? 0 : rowsIn(doc, pick).length - 1];
      const next = more ? null : dir < 0 ? rowAbove(doc, pick.from) : rowBelow(doc, only);
      if (next) pickRows(editor, { from: next.pos, to: next.pos + next.node.nodeSize });
      return true;
    };
    const erase = () => {
      const pick = picks.getState(editor.state);
      if (!pick) return false;
      removeRows(editor, pick);
      return true;
    };
    const inCell = () => editor.state.selection.$from.parent.type.name === "paragraph";
    return {
      Enter: () => {
        const { state } = editor;
        const { schema } = state;
        const pick = picks.getState(state);
        if (pick) {
          const lead = state.doc.nodeAt(pick.from)!.child(0);
          return go(
            caretNear(state.tr.setMeta(picks, null), pick.from + 1 + lead.nodeSize, -1),
          );
        }
        const { $from } = state.selection;
        if ($from.parent.type.name === "codeBlock") {
          // Two empty lines at the end leave the code.
          const atEnd = $from.parentOffset === $from.parent.content.size;
          if (!atEnd || !$from.parent.textContent.endsWith("\n\n")) return false;
          const tr = state.tr.delete($from.pos - 2, $from.pos);
          const row = rowAt(tr.selection.$from)!;
          tr.insert(row.pos + row.node.nodeSize, blank(schema));
          return go(caretNear(tr, row.pos + row.node.nodeSize + 2));
        }
        const here = line();
        if (!here) return false;
        const { row, attrs } = here;
        const { kind, open } = attrs;
        const empty = !$from.parent.content.size;
        if (empty && kind !== "text") {
          return go(state.tr.setNodeMarkup(row.pos + 1, undefined, { ...attrs, kind: "text" }));
        }
        if (empty && parentRow(state.doc, row.pos) && !row.node.maybeChild(1)) return shift(lift);
        const tr = state.tr.deleteSelection();
        const $at = tr.selection.$from;
        const next = kind === "bullet" || kind === "number" || kind === "todo" ? kind : "text";
        const at = rowAt($at)!;
        if (!$at.parentOffset && $at.parent.content.size) {
          tr.insert(at.pos, blank(schema, { kind: next }));
          return go(tr);
        }
        const rest = $at.parent.content.cut($at.parentOffset);
        tr.delete($at.pos, $at.end());
        const now = tr.doc.nodeAt(at.pos)!;
        const into = kind === "toggle" ? open : now.childCount > 1;
        const to = into ? at.pos + 1 + now.child(0).nodeSize : at.pos + now.nodeSize;
        tr.insert(to, schema.nodes.row.create(null, schema.nodes.line.create({ kind: next }, rest)));
        return go(tr.setSelection(TextSelection.create(tr.doc, to + 2)));
      },
      "Shift-Enter": () => (inCell() ? false : go(editor.state.tr.insertText("\n"))),
      Backspace: () => {
        if (erase()) return true;
        const { state } = editor;
        const { $from, empty } = state.selection;
        const row = rowAt($from);
        if (!row || !empty || $from.parentOffset) return false;
        if ($from.parent.type.name === "codeBlock") {
          const { parent } = $from;
          const made = state.schema.nodes.line.create(null, parent.content);
          return go(
            caretNear(
              state.tr.replaceWith($from.before(), $from.after(), made),
              $from.before() + 1,
            ),
          );
        }
        const here = line();
        if (!here) return false;
        const text = $from.parent;
        if (here.attrs.kind !== "text") {
          return go(
            state.tr.setNodeMarkup(row.pos + 1, undefined, { ...here.attrs, kind: "text" }),
          );
        }
        const up = parentRow(state.doc, row.pos);
        if (up && row.pos + row.node.nodeSize === up.pos + up.node.nodeSize - 1) return shift(lift);
        const above = rowAbove(state.doc, row.pos);
        if (!above) return true;
        const lead = above.node.child(0);
        const range = { from: above.pos, to: above.pos + above.node.nodeSize };
        if (lead.type.name !== "line") {
          if (isBlankRow(row.node)) {
            const tr = state.tr.delete(row.pos, row.pos + row.node.nodeSize);
            editor.view.dispatch(caretNear(tr, above.pos, 1));
          }
          pickRows(editor, range);
          return true;
        }
        const end = above.pos + lead.nodeSize;
        const under: PMNode[] = [];
        row.node.forEach((node, _offset, index) => {
          if (index) under.push(node);
        });
        const tr = state.tr.delete(row.pos, row.pos + row.node.nodeSize);
        if (under.length) tr.insert(row.pos, Fragment.from(under));
        tr.insert(end, text.content);
        return go(tr.setSelection(TextSelection.create(tr.doc, end)));
      },
      Delete: () => {
        if (erase()) return true;
        const { state } = editor;
        const here = line();
        const { $from, empty } = state.selection;
        if (!here || !empty || $from.parentOffset < $from.parent.content.size) return false;
        const below = rowBelow(state.doc, here.row);
        if (!below) return true;
        const lead = below.node.child(0);
        const to = below.pos + below.node.nodeSize;
        if (lead.type.name !== "line") {
          pickRows(editor, { from: below.pos, to });
          return true;
        }
        const under = below.node.content.cut(lead.nodeSize);
        const tr = state.tr.delete(below.pos, to);
        if (under.size) tr.insert(below.pos, under);
        tr.insert($from.pos, lead.content);
        return go(tr.setSelection(TextSelection.create(tr.doc, $from.pos)));
      },
      Tab: () => {
        if (inCell()) return false;
        if (editor.state.selection.$from.parent.type.name === "codeBlock") {
          return go(editor.state.tr.insertText("  "));
        }
        return shift(nest);
      },
      "Shift-Tab": () => (inCell() ? false : shift(lift)),
      Escape: () => {
        const pick = picks.getState(editor.state);
        if (pick) return go(caretNear(editor.state.tr, pick.from + 1).setMeta(picks, null));
        const range = chosen(editor.state);
        if (range) pickRows(editor, range);
        return true;
      },
      ArrowUp: step(-1, false),
      ArrowDown: step(1, false),
      "Shift-ArrowUp": step(-1, true),
      "Shift-ArrowDown": step(1, true),
      "Mod-Shift-ArrowUp": () => slideRows(editor, -1),
      "Mod-Shift-ArrowDown": () => slideRows(editor, 1),
      "Mod-d": () => {
        const range = chosen(editor.state);
        if (range) duplicateRows(editor, range);
        return true;
      },
      // The text of the line first, then the whole page.
      "Mod-a": () => {
        const { state } = editor;
        const { $from, from, to } = state.selection;
        const here = $from.parent.isTextblock && $from.sameParent(state.selection.$to);
        if (!picks.getState(state) && here && (from > $from.start() || to < $from.end())) {
          return go(state.tr.setSelection(TextSelection.create(state.doc, $from.start(), $from.end())));
        }
        pickRows(editor, { from: 0, to: state.doc.content.size });
        return true;
      },
      "Mod-k": () => openLinkEditor(editor),
      "Mod-Enter": () => {
        const here = line();
        if (!here || !["todo", "toggle"].includes(here.attrs.kind)) return false;
        const { attrs, row } = here;
        const change =
          attrs.kind === "todo" ? { checked: !attrs.checked } : { open: !attrs.open };
        return go(editor.state.tr.setNodeMarkup(row.pos + 1, undefined, { ...attrs, ...change }));
      },
    };
  },
  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin<Pick>({
        key: picks,
        state: {
          init: () => null,
          apply: (tr, was) => {
            const next = tr.getMeta(picks) as Pick | undefined;
            if (next !== undefined) return next;
            if (tr.selectionSet) return null;
            if (!tr.docChanged || !was) return was;
            // Someone else's typing moves picked rows; it does not let go of them.
            const from = tr.mapping.mapResult(was.from, 1);
            const to = tr.mapping.mapResult(was.to, -1);
            return from.deleted || to.deleted || to.pos <= from.pos
              ? null
              : { from: from.pos, to: to.pos };
          },
        },
        props: {
          decorations(state) {
            const out: Decoration[] = [];
            const pick = picks.getState(state);
            if (pick) {
              for (const { pos, node } of rowsIn(state.doc, pick)) {
                out.push(Decoration.node(pos, pos + node.nodeSize, { class: "n-picked" }));
              }
            }
            const { $from, empty } = state.selection;
            state.doc.descendants((node, pos) => {
              if (node.type.name === "line" && !node.content.size) {
                const here = empty && !pick && $from.parent === node;
                const name = here ? "n-empty n-here" : "n-empty";
                out.push(Decoration.node(pos, pos + node.nodeSize, { class: name }));
              }
              return !node.isTextblock && !node.isAtom;
            });
            return DecorationSet.create(state.doc, out);
          },
          // With whole blocks picked, typing does not replace them.
          handleTextInput: (view) => !!picks.getState(view.state),
          handleClickOn(view, _pos, _node, _at, event) {
            const mark = (event.target as HTMLElement).closest?.(".n-mark");
            const box = mark?.parentElement;
            const text = box?.querySelector(".n-text");
            if (!box || !text) return false;
            const pos = view.posAtDOM(text, 0) - 1;
            const attrs = view.state.doc.nodeAt(pos)?.attrs as LineAttrs | undefined;
            if (attrs?.kind === "toggle" && !editor.isEditable) {
              const open = box.dataset.open !== "true";
              const to = pos + view.state.doc.nodeAt(pos)!.nodeSize;
              view.dispatch(view.state.tr.setMeta(folds, { from: pos, to, open }));
              return true;
            }
            if (!editor.isEditable || !attrs) return false;
            if (attrs.kind === "callout") {
              calloutPick.set({ pos, rect: mark!.getBoundingClientRect() });
              return true;
            }
            if (attrs.kind !== "todo" && attrs.kind !== "toggle") return false;
            const change =
              attrs.kind === "todo" ? { checked: !attrs.checked } : { open: !attrs.open };
            view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, { ...attrs, ...change }));
            return true;
          },
        },
      }),
      new Plugin<DecorationSet>({
        key: folds,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, was) {
            const next = tr.getMeta(folds) as { from: number; to: number; open: boolean } | undefined;
            const now = was.map(tr.mapping, tr.doc);
            if (!next) return now;
            const mark = Decoration.node(next.from, next.to, { "data-open": String(next.open) });
            return now
              .remove(now.find(next.from, next.to).filter((one) => one.from === next.from))
              .add(tr.doc, [mark]);
          },
        },
        props: { decorations: (state) => (editor.isEditable ? null : folds.getState(state)) },
      }),
      new Plugin<DecorationSet>({
        key: flashKey,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, was) {
            const next = tr.getMeta(flashKey) as { from: number; to: number } | null | undefined;
            if (next === null) return DecorationSet.empty;
            if (next) {
              const mark = Decoration.node(next.from, next.to, { class: "n-flash" });
              return DecorationSet.create(tr.doc, [mark]);
            }
            return was.map(tr.mapping, tr.doc);
          },
        },
        props: { decorations: (state) => flashKey.getState(state) },
      }),
    ];
  },
});
