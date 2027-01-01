// SPDX-License-Identifier: Apache-2.0

import type { WasmDocument } from "../pkg/misty_docs_wasm";

export interface FindScopeRange {
  startNode: string;
  startOffset: number;
  endNode: string;
  endOffset: number;
}

export type PositionComparator = (aNode: string, aOff: number, bNode: string, bOff: number) => boolean;

export function matchWithinScope(match: FindScopeRange, scope: FindScopeRange, posLE: PositionComparator): boolean {
  const { startNode, startOffset, endNode, endOffset } = scope;
  const node = match.startNode;
  if (node === startNode) {
    if (match.startOffset < startOffset) return false;
    return node === endNode ? match.endOffset <= endOffset : true;
  }
  if (node === endNode) return match.endOffset <= endOffset;
  return (
    posLE(startNode, startOffset, node, match.startOffset) &&
    posLE(node, match.endOffset, endNode, endOffset)
  );
}

export function positionComparator(doc: Pick<WasmDocument, "selectionEdge">): PositionComparator {
  return (aNode: string, aOff: number, bNode: string, bOff: number) => {
    if (aNode === bNode) return aOff <= bOff;
    const edge = doc.selectionEdge(aNode, aOff, bNode, bOff, false);
    const aIsEarlier = edge.node === aNode;
    edge.free();
    return aIsEarlier;
  };
}
