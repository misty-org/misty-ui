// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The Outline panel's heading tree — a real `role="tree"` since ADR-049.
//
// `documentOutline()` returns `"{level}\t{node}\t{collapsed}\t{text}"` rows in
// document order and this turns them into the panel's rows. Extracted from
// `main.js` (`module_seams`) because the outline is the same enumeration the
// References tab is about and it decided nothing that needed the application;
// what stays in `main.js` is putting the caret somewhere and painting it.
//
// It takes its vocabulary as INPUT (`emptyText`, `labels`), so this module holds
// no user-facing English and the extraction added no unrouted-string debt — the
// discipline `ruler.mjs` was extracted under.
//
// ---- WHAT CHANGED, AND WHY IT IS NOT A FLAT LIST ANY MORE -------------------
//
// This was a flat list of `<button class="outline-item lvl-N">` with
// `aria-current="location"`: no disclosure, no `aria-expanded`, no `role="tree"`.
// A reader could navigate the outline and could not FOLD anything, which was
// half of why ADR-049 had been specified three times without a user ever being
// able to fold a heading.
//
// It is now ARIA's tree pattern: `role="tree"` on the container, `role="treeitem"`
// per row, `aria-level` / `aria-expanded` / `aria-posinset` / `aria-setsize`, a
// roving `tabindex` so the whole tree is ONE tab stop, and a real focusable
// `<button>` for the disclosure.
//
// **ONLYOFFICE is the floor here and explicitly not the ceiling.** Their generic
// `TreeView` does set `aria-expanded` and `aria-level`
// (`web-apps/apps/common/main/lib/component/TreeView.js:243`, `:253`) — but
// `role="tree"` has **zero hits** in `web-apps/apps`, so the attributes sit on
// elements that are not a tree, and their caret is a bare
// `<div class="tree-caret">` (`TreeView.js:181`) with no role and no `tabindex`,
// which cannot satisfy an `aria-expanded` requirement and cannot be reached by
// keyboard at all. And none of it folds anything: `grep -rinI "collaps"
// sdkjs/word` is 0 hits across their whole Word engine.
//
// The keyboard model and the row-visibility rule live in `fold_view.mjs`, where
// `node` can run them without a browser. This module does the DOM and nothing
// else: every decision it appears to make is a function call.

import { parseOutlineRows, siblingPositions, treeKeyAction, visibleOutlineRows } from "./fold_view";
import type { VisibleOutlineRow } from "./fold_view";
import { commit, defineLocal, defineSlice, elementOf, maybeCurrentScope, type DocsScope } from "./scope";

export interface OutlinePlace {
  node: string;
  page: number;
  y: number;
}

export interface OutlineLabels {
  tree?: string;
  collapse?: string;
  expand?: string;
}

/** One row of the tree as `OutlineTree` renders it: the visible row and its place among its siblings. */
export interface OutlineRowView extends VisibleOutlineRow {
  posinset: number;
  setsize: number;
}

/** What the Outline panel's list renders (`ui/OutlineTree.tsx`): `rows` is null until the list is first built,
 *  and empty with `emptyText` when the document has no headings. */
export const outlineSlice = defineSlice("outline", () => ({
  rows: null as readonly OutlineRowView[] | null,
  emptyText: "",
  labels: {} as OutlineLabels,
  toggleEnabled: false,
  toggleWithheldReason: "",
  activeNode: "",
  roveIndex: 0,
}));

/** What the rows do when chosen or folded, for the build that rendered them. */
export const outlineHandlers = defineLocal("outlineHandlers", () => ({
  onPick: null as ((node: string) => void) | null,
  onToggle: null as ((node: string, collapsed: boolean) => void) | null,
}));

/** The name a row's activator is handed to module code under (`useElementRef`), for the roving focus. */
export function outlineItemRef(index: number): string {
  return `outlineItem:${index}`;
}

export interface RenderOutlineOptions {
  emptyText: string;
  onPick: (node: string) => void;
  activeNode?: string;
  onToggle?: ((node: string, collapsed: boolean) => void) | null;
  toggleWithheldReason?: string;
  labels?: OutlineLabels;
}

/**
 * The heading whose section holds the point (`page`, `y` in twips): the last
 * heading at or before it in reading order, or null before the first heading.
 * `places` is `{ node, page, y }` in document order. Pure.
 */
export function outlineSectionAt(places: readonly OutlinePlace[], page: number, y: number): string | null {
  return outlineSectionAtBy(places.length, (i) => places[i], page, y);
}

/**
 * `outlineSectionAt` over places read ON DEMAND: `placeOf(i)` gives heading
 * `i`'s `{ node, page, y }` (or null when it has no place on the pages, a
 * heading inside a folded range for example). Binary search, so it reads
 * O(log headings) places — the caller's `placeOf` is one engine `caretRect`,
 * and reading every heading's on each caret move was O(headings) engine calls
 * per keystroke (SKILL §2, §8). An unplaced heading is skipped by trying its
 * nearest placed neighbour below it in the probed range.
 */
export function outlineSectionAtBy(
  count: number,
  placeOf: (index: number) => OutlinePlace | null | undefined,
  page: number,
  y: number,
): string | null {
  let lo = 0;
  let hi = count - 1;
  let found: string | null = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    let probe = mid;
    let at = placeOf(probe);
    while (!at && probe > lo) at = placeOf(--probe);
    if (!at) {
      lo = mid + 1;
      continue;
    }
    if (at.page < page || (at.page === page && at.y <= y)) {
      found = at.node;
      lo = mid + 1;
    } else {
      hi = probe - 1;
    }
  }
  return found;
}

/** Marks the row whose node the caret is in, and unmarks every other.
 *
 *  `aria-current="location"` and not `aria-selected`: the rows navigate, and
 *  "location" is the value for "this is where you are in the document". It is
 *  deliberately kept now that the rows are `treeitem`s — `aria-selected` would
 *  claim a selection model this tree does not have, and the caret's heading is a
 *  location rather than a selected item. */
export function reflectOutlineActive(_body: ParentNode, activeNode: string, scope: DocsScope | null = maybeCurrentScope()): void {
  if (!scope) return;
  commit(() => outlineSlice.set(scope, { activeNode }));
}

/** Moves the roving tabindex to `index` and focuses that row.
 *
 *  A tree is ONE tab stop: exactly one row is `tabindex="0"` and the rest are
 *  `-1`, so Tab leaves the tree rather than walking every heading in the
 *  document. Without this a 400-heading outline is 400 tab stops, which is the
 *  accessibility failure a flat list of buttons has by construction. */
export function roveOutline(scope: DocsScope, index: number): void {
  commit(() => outlineSlice.set(scope, { roveIndex: index }));
  elementOf(scope, outlineItemRef(index))?.focus();
}

/** What the tree does with a key, from `treeKeyAction`: moves the roving focus, picks or folds. */
export function outlineKey(scope: DocsScope, event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const { rows, roveIndex } = outlineSlice.get(scope);
  const { onPick, onToggle } = outlineHandlers(scope);
  const visible = rows ?? [];
  const index = roveIndex < visible.length ? roveIndex : 0;
  const action = treeKeyAction(event.key, { index, visible });
  if (action.kind === "none") return;
  event.preventDefault();
  switch (action.kind) {
    case "focus":
      roveOutline(scope, action.index!);
      break;
    case "activate":
      onPick?.(action.node!);
      break;
    case "collapse":
    case "expand":
      if (onToggle) onToggle(action.node!, action.kind === "collapse");
      break;
    case "expandSiblings":
      if (onToggle) for (const node of action.nodes!) onToggle(node, false);
      break;
    default:
      break;
  }
}

/**
 * Rebuilds `body` from `rows`.
 *
 * O(rows): one pass, no lookup-by-id inside it. `documentOutline` used to call
 * `paragraph_properties` per node and each of those was a linear scan, which is
 * how this panel came to cost 1.3M x 1.3M block visits on a real file — the
 * reason `main-thread-budget.spec.mjs` still has a row for opening it.
 *
 * `onPick(node)` is what a row does when it is chosen. `onToggle(node,
 * collapsed)` folds or unfolds; when it is **absent** every disclosure renders
 * `aria-disabled` with `toggleWithheldReason` as its title, because a control
 * that looks live and does nothing is worse than one that says why it cannot
 * (`SKILL` §10). `emptyText` and `labels` are passed in so this module holds no
 * user-facing English.
 *
 * @param {HTMLElement} body
 * @param {string[]} rows engine `documentOutline()` output
 * @param {{
 *   emptyText: string,
 *   onPick: (node: string) => void,
 *   activeNode?: string,
 *   onToggle?: (node: string, collapsed: boolean) => void,
 *   toggleWithheldReason?: string,
 *   labels?: {tree?: string, collapse?: string, expand?: string},
 * }} options
 */
export function renderOutline(
  _body: HTMLElement,
  rows: readonly string[],
  { emptyText, onPick, activeNode = "", onToggle = null, toggleWithheldReason = "", labels = {} }: RenderOutlineOptions,
  scope: DocsScope | null = maybeCurrentScope(),
): void {
  if (!scope) return;
  const parsed = parseOutlineRows(rows);
  const visible = visibleOutlineRows(parsed);
  const positions = siblingPositions(visible);
  const handlers = outlineHandlers(scope);
  handlers.onPick = onPick;
  handlers.onToggle = onToggle;
  commit(() =>
    outlineSlice.set(scope, {
      rows: visible.map((row, at) => ({ ...row, posinset: positions[at].posinset, setsize: positions[at].setsize })),
      emptyText,
      labels,
      toggleEnabled: !!onToggle,
      toggleWithheldReason,
      activeNode,
      roveIndex: 0,
    }),
  );
}
