// Finding, moving and changing whole rows of a page.
import type { Editor, JSONContent } from "@tiptap/core";
import { Fragment, type Node as PMNode, type Schema } from "@tiptap/pm/model";
import { PluginKey, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { cloneEmbeddedData } from "../canvas/editor/editor/blockops";
import { newBlockId } from "../canvas/editor/editor/blockId";
import type { LineAttrs } from "./schema";

type Pos = ReturnType<PMNode["resolve"]>;
export interface At {
  pos: number;
  node: PMNode;
}
export interface Range {
  from: number;
  to: number;
}

export const blank = (schema: Schema, attrs: Partial<LineAttrs> = {}) =>
  schema.nodes.row.create(null, schema.nodes.line.create(attrs));

const isLine = (node: PMNode | null | undefined) => node?.type.name === "line";
const isClosed = (row: PMNode) =>
  isLine(row.child(0)) && row.child(0).attrs.kind === "toggle" && !row.child(0).attrs.open;
/** An empty line with nothing under it. */
export const isBlankRow = (row: PMNode | null | undefined) =>
  !!row &&
  row.type.name === "row" &&
  row.childCount === 1 &&
  isLine(row.child(0)) &&
  !row.child(0).content.size;

/** The row that holds a position. */
export function rowAt($pos: Pos): At | null {
  for (let depth = $pos.depth; depth > 0; depth--) {
    if ($pos.node(depth).type.name === "row") {
      return { pos: $pos.before(depth), node: $pos.node(depth) };
    }
  }
  return null;
}
export function parentRow(doc: PMNode, pos: number): At | null {
  const $row = doc.resolve(pos);
  return $row.parent.type.name === "row" ? { pos: $row.before(), node: $row.parent } : null;
}
export function rowBefore(doc: PMNode, pos: number): At | null {
  const node = doc.resolve(pos).nodeBefore;
  return node?.type.name === "row" ? { pos: pos - node.nodeSize, node } : null;
}
export function rowAfter(doc: PMNode, pos: number): At | null {
  const node = doc.resolve(pos).nodeAfter;
  return node?.type.name === "row" ? { pos, node } : null;
}
/** The rows that stand side by side in a range. */
export function rowsIn(doc: PMNode, { from, to }: Range): At[] {
  const out: At[] = [];
  let pos = from;
  while (pos < to) {
    const node = doc.nodeAt(pos);
    if (!node) break;
    out.push({ pos, node });
    pos += node.nodeSize;
  }
  return out;
}
/** The next row a reader sees below this one, without leaving its column. */
export function rowBelow(doc: PMNode, row: At): At | null {
  if (row.node.childCount > 1 && !isClosed(row.node)) {
    return { pos: row.pos + 1 + row.node.child(0).nodeSize, node: row.node.child(1) };
  }
  for (let at: At | null = row; at; at = parentRow(doc, at.pos)) {
    const next = rowAfter(doc, at.pos + at.node.nodeSize);
    if (next) return next;
  }
  return null;
}
/** The row a reader sees just above this one, without leaving its column. */
export function rowAbove(doc: PMNode, pos: number): At | null {
  let above = rowBefore(doc, pos);
  while (above && above.node.childCount > 1 && !isClosed(above.node)) {
    const last: PMNode = above.node.lastChild!;
    above = { pos: above.pos + above.node.nodeSize - 1 - last.nodeSize, node: last };
  }
  return above ?? parentRow(doc, pos);
}

export const caretNear = (tr: Transaction, pos: number, side: -1 | 1 = 1) =>
  tr.setSelection(
    TextSelection.near(tr.doc.resolve(Math.max(0, Math.min(pos, tr.doc.content.size))), side),
  );

/* ---------- Picking whole rows ---------- */

export type Pick = Range | null;
export const picks = new PluginKey<Pick>("pagePicks");

export function pickRows(editor: Editor, pick: Pick) {
  const tr = editor.state.tr;
  if (pick) {
    tr.setSelection(
      TextSelection.between(tr.doc.resolve(pick.from + 1), tr.doc.resolve(pick.to - 1)),
    );
  }
  editor.view.dispatch(tr.setMeta(picks, pick));
}

/** The whole rows a selection reaches across, or null while it stays in one line or one table. */
export function reach(state: EditorState): Pick {
  const { $from, $to } = state.selection;
  if ($from.sameParent($to)) return null;
  const depth = $from.sharedDepth($to.pos);
  for (let d = depth; d > 0; d--) if ($from.node(d).type.name === "table") return null;
  const name = $from.node(depth).type.name;
  if (name === "columns") return { from: $from.before(depth - 1), to: $from.after(depth - 1) };
  if (name === "row" && $from.index(depth) === 0) {
    return { from: $from.before(depth), to: $from.after(depth) };
  }
  return { from: $from.before(depth + 1), to: $to.after(depth + 1) };
}

/** What a command works on: the picked rows, else the row with the caret. */
export function chosen(state: EditorState): Range | null {
  const pick = picks.getState(state);
  if (pick) return pick;
  const row = rowAt(state.selection.$from);
  return row && { from: row.pos, to: row.pos + row.node.nodeSize };
}

/* ---------- Moving ---------- */

/** Puts rows under the one before them. Returns where they start, or null when they can't. */
export function nest(tr: Transaction, { from, to }: Range): number | null {
  const above = rowBefore(tr.doc, from);
  if (!above) return null;
  const moved = tr.doc.slice(from, to).content;
  tr.delete(from, to).insert(from - 1, moved);
  if (isClosed(above.node)) {
    tr.setNodeMarkup(above.pos + 1, undefined, { ...above.node.child(0).attrs, open: true });
  }
  return from - 1;
}

/** Takes rows out from under theirs. What followed them there goes under the last of them, so
 *  nothing changes place on the page. */
export function lift(tr: Transaction, { from, to }: Range): number | null {
  const up = parentRow(tr.doc, from);
  if (!up) return null;
  const end = up.pos + up.node.nodeSize - 1;
  const rows = rowsIn(tr.doc, { from, to }).map((row) => row.node);
  const rest = tr.doc.slice(to, end).content;
  if (rest.size) {
    let last = rows[rows.length - 1];
    if (isClosed(last)) {
      const lead = last.child(0);
      last = last.copy(
        last.content.replaceChild(0, lead.type.create({ ...lead.attrs, open: true }, lead.content)),
      );
    }
    rows[rows.length - 1] = last.copy(last.content.append(rest));
  }
  tr.delete(from, end).insert(from + 1, rows);
  return from + 1;
}

/** Columns left with one side become plain rows again, and widths that no longer fit go. */
export function tidy(tr: Transaction) {
  for (let again = true; again; ) {
    again = false;
    tr.doc.descendants((node, pos) => {
      if (again) return false;
      if (node.type.name !== "columns") return !node.isTextblock;
      const widths = node.attrs.widths ? String(node.attrs.widths).split(",").length : 0;
      if (node.childCount === 1) {
        const $row = tr.doc.resolve(pos);
        const under = $row.parent.content.cut(node.nodeSize);
        tr.replaceWith($row.before(), $row.after(), node.child(0).content.append(under));
        again = true;
        return false;
      }
      if (widths && widths !== node.childCount) {
        tr.setNodeMarkup(pos, undefined, { ...node.attrs, widths: null });
      }
      return true;
    });
  }
}

export type Spot = { pos: number; where: "before" | "after" | "inside" | "left" | "right" };

/** Moves rows to another place on the page; beside another row makes columns. */
export function moveRows(editor: Editor, { from, to }: Range, spot: Spot) {
  const { state } = editor;
  const target = state.doc.nodeAt(spot.pos);
  const beside = spot.where === "left" || spot.where === "right";
  if (!target || (spot.pos >= from && spot.pos < to)) return;
  if (beside && from > spot.pos && to <= spot.pos + target.nodeSize) return;
  const moved = state.doc.slice(from, to).content;
  const $from = state.doc.resolve(from);
  const tr = state.tr;
  const wholeColumn =
    $from.parent.type.name === "column" && $from.parent.content.size === to - from;
  const end = spot.pos + target.nodeSize;
  if (beside) {
    const { row, columns, column } = state.schema.nodes;
    const $target = state.doc.resolve(spot.pos);
    const side = column.create(null, moved);
    if ($target.parent.type.name === "column") {
      tr.insert(spot.where === "left" ? $target.before() : $target.after(), side);
    } else {
      const own = column.create(null, target);
      const both = spot.where === "left" ? [side, own] : [own, side];
      tr.replaceWith(spot.pos, end, row.create(null, columns.create(null, both)));
    }
  } else {
    const at = spot.where === "before" ? spot.pos : spot.where === "after" ? end : end - 1;
    tr.insert(at, moved);
    if (spot.where === "inside" && isClosed(target)) {
      const lead = tr.mapping.map(spot.pos, 1) + 1;
      tr.setNodeMarkup(lead, undefined, { ...target.child(0).attrs, open: true });
    }
  }
  // Where the rows were, wherever the new copy went.
  const a = tr.mapping.map(wholeColumn ? $from.before() : from, 1);
  const b = tr.mapping.map(wholeColumn ? $from.after() : to, -1);
  if (b > a) tr.delete(a, b);
  tidy(tr);
  editor.view.dispatch(caretNear(tr, tr.mapping.map(spot.pos) + 1).setMeta(picks, null));
  editor.view.focus();
}

/** Moves the chosen rows one place up or down among the rows beside them. */
export function slideRows(editor: Editor, step: -1 | 1): boolean {
  const { state } = editor;
  const range = chosen(state);
  if (!range) return false;
  const next = step < 0 ? rowBefore(state.doc, range.from) : rowAfter(state.doc, range.to);
  if (!next) return true;
  const inside = state.selection.from - range.from;
  const moved = state.doc.slice(range.from, range.to).content;
  const at = step < 0 ? next.pos : range.from + next.node.nodeSize;
  const tr = state.tr.delete(range.from, range.to).insert(at, moved);
  if (picks.getState(state)) {
    const pick = { from: at, to: at + (range.to - range.from) };
    tr.setSelection(
      TextSelection.between(tr.doc.resolve(pick.from + 1), tr.doc.resolve(pick.to - 1)),
    ).setMeta(picks, pick);
  } else caretNear(tr, at + inside);
  editor.view.dispatch(tr.scrollIntoView());
  return true;
}

/* ---------- Changing ---------- */

export function removeRows(editor: Editor, { from, to }: Range) {
  const tr = editor.state.tr;
  const $from = tr.doc.resolve(from);
  const only = $from.parent.type.name !== "row" && $from.parent.content.size === to - from;
  if (only && $from.parent.type.name === "column") tr.delete($from.before(), $from.after());
  else if (only) tr.replaceWith(from, to, blank(editor.schema));
  else tr.delete(from, to);
  tidy(tr);
  editor.view.dispatch(caretNear(tr, from - 2, from > 2 ? -1 : 1).setMeta(picks, null));
  editor.view.focus();
}

/** A copy of rows: no block ids of theirs, and their own copy of a database or a board. */
export function copyOf(schema: Schema, content: Fragment): PMNode[] {
  const out: PMNode[] = [];
  const fresh = (json: JSONContent): JSONContent => ({
    ...json,
    ...(json.type === "row" ? { attrs: { ...json.attrs, id: null } } : {}),
    ...(json.content ? { content: json.content.map(fresh) } : {}),
  });
  content.forEach((node) => {
    const json = JSON.parse(JSON.stringify(node.toJSON())) as JSONContent;
    out.push(schema.nodeFromJSON(cloneEmbeddedData(fresh(json) as Record<string, unknown>)));
  });
  return out;
}

export function duplicateRows(editor: Editor, { from, to }: Range) {
  const { state, view } = editor;
  const tr = state.tr.insert(to, copyOf(state.schema, state.doc.slice(from, to).content));
  const pick = { from: to, to: to + (to - from) };
  tr.setSelection(
    TextSelection.between(tr.doc.resolve(pick.from + 1), tr.doc.resolve(pick.to - 1)),
  );
  view.dispatch(tr.setMeta(picks, pick).scrollIntoView());
}

export type Turn = { type: "line"; attrs: Partial<LineAttrs> } | { type: "codeBlock" };

/** Turns the text of rows into another kind of text. Rows that hold no text stay as they are. */
export function turnInto(editor: Editor, range: Range, turn: Turn) {
  const { tr, schema, doc } = editor.state;
  for (const { pos, node } of rowsIn(doc, range)) {
    const lead = node.child(0);
    const at = tr.mapping.map(pos + 1);
    if (turn.type === "codeBlock") {
      if (!isLine(lead)) continue;
      const text = lead.textBetween(0, lead.content.size, "\n", leafText);
      tr.replaceWith(
        at,
        at + lead.nodeSize,
        schema.nodes.codeBlock.create(null, text ? schema.text(text) : null),
      );
    } else if (isLine(lead)) {
      tr.setNodeMarkup(at, undefined, { ...lead.attrs, kind: "text", open: true, ...turn.attrs });
    } else if (lead.type.name === "codeBlock") {
      tr.replaceWith(at, at + lead.nodeSize, schema.nodes.line.create(turn.attrs, lead.content));
    }
  }
  editor.view.dispatch(tr.setMeta(picks, null));
  editor.view.focus();
}
const leafText = (node: PMNode) => {
  const text = node.type.spec.renderText as ((props: { node: PMNode }) => string) | undefined;
  return text?.({ node }) ?? String(node.attrs.label ?? node.attrs.date ?? "");
};

export function paintRows(editor: Editor, range: Range, color: string) {
  const { tr, doc } = editor.state;
  for (const { pos, node } of rowsIn(doc, range)) {
    tr.setNodeMarkup(pos, undefined, { ...node.attrs, color });
  }
  editor.view.dispatch(tr);
}

/** Puts new rows where the caret is: in place of an empty line, else after it. The caret goes to
 *  `caret` rows' first line, or to the line after what was placed. */
export function placeRows(editor: Editor, at: Range | null, rows: JSONContent[], stay = false) {
  const { state } = editor;
  const tr = state.tr;
  if (at && at.to > at.from) tr.delete(at.from, at.to);
  const row = rowAt(at ? tr.doc.resolve(at.from) : tr.selection.$to);
  const made = rows.map((json) => state.schema.nodeFromJSON(json));
  const size = made.reduce((sum, node) => sum + node.nodeSize, 0);
  const swap = !!row && isBlankRow(row.node);
  const from = !row ? tr.doc.content.size : swap ? row.pos : row.pos + row.node.nodeSize;
  const to = swap ? row.pos + row.node.nodeSize : from;
  const follows = tr.doc.resolve(to).nodeAfter;
  // Always a line to go on writing in, reusing an empty one that is already there.
  const add = !stay && !isBlankRow(follows);
  tr.replaceWith(from, to, add ? [...made, blank(state.schema)] : made);
  caretNear(tr, stay ? from + 2 : from + size + 1);
  editor.view.dispatch(tr.scrollIntoView());
  editor.view.focus();
  return from;
}

/** Makes the line with the caret this kind of text, or adds one after a line with words in it. */
export function placeLine(editor: Editor, at: Range, attrs: Partial<LineAttrs>) {
  const { state } = editor;
  const tr = state.tr.delete(at.from, at.to);
  const row = rowAt(tr.doc.resolve(at.from));
  if (!row) return;
  const lead = row.node.child(0);
  if (isLine(lead) && !lead.content.size) {
    tr.setNodeMarkup(row.pos + 1, undefined, { ...lead.attrs, kind: "text", open: true, ...attrs });
    caretNear(tr, row.pos + 2);
  } else {
    const to = row.pos + row.node.nodeSize;
    tr.insert(to, blank(state.schema, attrs));
    caretNear(tr, to + 2);
  }
  editor.view.dispatch(tr.scrollIntoView());
  editor.view.focus();
}

/* ---------- Links to a block ---------- */

/** The row's id, given now when it has none. */
export function rowId(editor: Editor, pos: number): string | null {
  const node = editor.state.doc.nodeAt(pos);
  if (!node || node.type.name !== "row") return null;
  if (node.attrs.id) return String(node.attrs.id);
  if (!editor.isEditable) return null;
  const id = newBlockId();
  editor.view.dispatch(
    editor.state.tr
      .setNodeMarkup(pos, undefined, { ...node.attrs, id })
      .setMeta("addToHistory", false),
  );
  return id;
}

export function findRow(doc: PMNode, id: string): At | null {
  let found: At | null = null;
  doc.descendants((node, pos) => {
    if (!found && node.type.name === "row" && node.attrs.id === id) found = { pos, node };
    return !found && !node.isTextblock;
  });
  return found;
}
