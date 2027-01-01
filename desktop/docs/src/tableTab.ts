// SPDX-License-Identifier: Apache-2.0

import type { CellTextRange } from "../pkg/misty_docs_wasm";

export interface CellContentsTarget {
  node: string;
  offset: number;
}

export interface CellContentsSelection {
  anchor: CellContentsTarget;
  focus: CellContentsTarget;
}

export function cellContentsSelection(
  doc: { cellTextRange(node: string): CellTextRange | null | undefined },
  target: CellContentsTarget,
): CellContentsSelection | null {
  const range = doc.cellTextRange(target.node);
  try {
    if (!range?.found) return null;
    const anchor = { node: range.startNode, offset: range.startOffset };
    const focus = { node: range.endNode, offset: range.endOffset };
    if (anchor.node === focus.node && anchor.offset === focus.offset) return null;
    return { anchor, focus };
  } finally {
    range?.free?.();
  }
}
