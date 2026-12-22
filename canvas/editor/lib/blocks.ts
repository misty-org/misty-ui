// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The one way to reach a database's, board's or sheet's data in a canvas document.
import * as Y from "yjs";

export type BlockRoot = "databases" | "boards" | "sheets";

/** The block's map; `undefined` when it is not there. */
export function blockMap(doc: Y.Doc, root: BlockRoot, id: string): Y.Map<unknown> | undefined {
  const v = doc.getMap(root).get(id);
  return v instanceof Y.Map ? v : undefined;
}

/** Calls `fn` on any change to a block of `root`. Returns the unsubscribe. */
export function observeBlocks(doc: Y.Doc, root: BlockRoot, fn: () => void): () => void {
  const m = doc.getMap(root);
  m.observeDeep(fn);
  return () => m.unobserveDeep(fn);
}
