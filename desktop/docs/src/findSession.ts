// SPDX-License-Identifier: Apache-2.0

import type { WasmDocument } from "../pkg/misty_docs_wasm";

export interface FindSessionPosition {
  node: string;
  offset: number;
}

export interface FindSessionMatch {
  startNode: string;
  startOffset: number;
  endNode: string;
  endOffset: number;
}

export type FindSessionPosLE = (aNode: string, aOff: number, bNode: string, bOff: number) => boolean;

export interface FindSessionStep {
  current?: number;
  forward?: boolean;
  incremental?: boolean;
  anchor?: FindSessionPosition | null;
  from?: FindSessionPosition | null;
}

export interface FindSessionIo {
  getDoc(): Pick<WasmDocument, "selectionEdge" | "selectionRects"> | null;
  getSelection(): { anchor: FindSessionPosition; focus: FindSessionPosition } | null;
  isImplicit(): boolean;
  place(flat: Int32Array | number[], kind: string): void;
  revisionKey(): unknown;
  active(): boolean;
  repaint(): void;
  rescan(): void;
  schedule?: (fn: () => void, ms: number) => unknown;
}

export interface FindSession {
  anchorHere(): void;
  anchor(): FindSessionPosition | null;
  pick(matches: FindSessionMatch[], forward: boolean, incremental: boolean): number;
  show(matches: FindSessionMatch[]): number;
  clear(): void;
  paint(): void;
}

export const FIND_MATCH_CLASS = "find-match";
export const FIND_CURRENT_CLASS = "find-match find-match-current";

export const FIND_RESCAN_DELAY_MS = 250;

export function firstMatchAtOrAfter(matches: Array<{ startNode: string; startOffset: number }>, from: FindSessionPosition | null | undefined, posLE: FindSessionPosLE): number {
  if (!from) return 0;
  const index = matches.findIndex((m) => posLE(from.node, from.offset, m.startNode, m.startOffset));
  return index >= 0 ? index : 0;
}

export function lastMatchBefore(matches: Array<{ startNode: string; startOffset: number }>, from: FindSessionPosition | null | undefined, posLE: FindSessionPosLE): number {
  if (!from) return matches.length - 1;
  for (let i = matches.length - 1; i >= 0; i--) {
    const m = matches[i]!;
    if (!posLE(from.node, from.offset, m.startNode, m.startOffset)) return i;
  }
  return matches.length - 1;
}

export function stepIndex(matches: Array<{ startNode: string; startOffset: number }>, { current = -1, forward = true, incremental = false, anchor = null, from = null }: FindSessionStep, posLE: FindSessionPosLE): number {
  if (!matches.length) return -1;
  if (incremental) return firstMatchAtOrAfter(matches, anchor, posLE);
  if (current >= 0) return (current + (forward ? 1 : matches.length - 1)) % matches.length;
  return forward ? firstMatchAtOrAfter(matches, from, posLE) : lastMatchBefore(matches, from, posLE);
}

function enginePosLE(doc: Pick<WasmDocument, "selectionEdge">): FindSessionPosLE {
  return (aNode: string, aOff: number, bNode: string, bOff: number) => {
    if (aNode === bNode) return aOff <= bOff;
    const edge = doc.selectionEdge(aNode, aOff, bNode, bOff, false);
    const aIsEarlier = edge.node === aNode;
    edge.free();
    return aIsEarlier;
  };
}

export function createFindSession(io: FindSessionIo): FindSession {
  const schedule = io.schedule ?? ((fn: () => void, ms: number) => setTimeout(fn, ms));
  let anchor: FindSessionPosition | null = null;
  let shown: FindSessionMatch[] = [];
  let shownCurrent = -1;
  let shownKey: unknown = null;
  let rects: Array<Int32Array | number[]> | null = null;
  let repaintQueued = false;
  let rescanQueued = false;

  function selectionStart(): FindSessionPosition | null {
    const doc = io.getDoc();
    const selection = io.getSelection();
    if (!doc || !selection || io.isImplicit()) return null;
    const { anchor: a, focus: f } = selection;
    if (a.node === f.node) return { node: a.node, offset: Math.min(a.offset, f.offset) };
    const edge = doc.selectionEdge(a.node, a.offset, f.node, f.offset, false);
    const start = { node: edge.node, offset: edge.offset };
    edge.free();
    return start;
  }

  function currentIndex(matches: FindSessionMatch[]): number {
    const selection = io.getSelection();
    if (!selection || io.isImplicit()) return -1;
    return matches.findIndex(
      (m) => m.startNode === selection.anchor.node && m.startOffset === selection.anchor.offset,
    );
  }

  function queueRepaint() {
    if (repaintQueued) return;
    repaintQueued = true;
    queueMicrotask(() => {
      if (!repaintQueued) return;
      repaintQueued = false;
      io.repaint();
    });
  }

  return {
    anchorHere() {
      anchor = selectionStart();
    },

    anchor() {
      return anchor;
    },

    pick(matches: FindSessionMatch[], forward: boolean, incremental: boolean) {
      const doc = io.getDoc();
      if (!doc || !matches.length) return -1;
      const posLE = enginePosLE(doc);
      const index = stepIndex(
        matches,
        incremental
          ? { incremental: true, anchor }
          : { current: currentIndex(matches), forward, from: selectionStart() },
        posLE,
      );
      if (!incremental && index >= 0) {
        anchor = { node: matches[index]!.startNode, offset: matches[index]!.startOffset };
      }
      return index;
    },

    show(matches: FindSessionMatch[]) {
      shown = matches;
      shownCurrent = currentIndex(matches);
      shownKey = io.revisionKey();
      rects = null;
      queueRepaint();
      return shownCurrent;
    },

    clear() {
      if (!shown.length) return;
      shown = [];
      shownCurrent = -1;
      rects = null;
      queueRepaint();
    },

    paint() {
      repaintQueued = false;
      if (!shown.length || !io.active()) return;
      const doc = io.getDoc();
      if (!doc) return;
      if (shownKey !== io.revisionKey()) {
        if (!rescanQueued) {
          rescanQueued = true;
          schedule(() => {
            rescanQueued = false;
            if (io.active() && shownKey !== io.revisionKey()) io.rescan();
          }, FIND_RESCAN_DELAY_MS);
        }
        return;
      }
      if (!rects) {
        rects = shown.map((m) => {
          try {
            return doc.selectionRects(m.startNode, m.startOffset, m.endNode, m.endOffset);
          } catch {
            return [];
          }
        });
      }
      for (let i = 0; i < shown.length; i++) {
        const flat = rects[i]!;
        const kind = i === shownCurrent ? FIND_CURRENT_CLASS : FIND_MATCH_CLASS;
        for (let r = 0; r + 4 < flat.length; r += 5) io.place(Array.prototype.slice.call(flat, r, r + 5), kind);
      }
    },
  };
}
