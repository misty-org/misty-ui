// SPDX-License-Identifier: Apache-2.0

import * as Y from "yjs";

export type BlockRoot = "databases" | "boards" | "sheets";

export function blockMap(doc: Y.Doc, root: BlockRoot, id: string): Y.Map<unknown> | undefined {
  const v = doc.getMap(root).get(id);
  return v instanceof Y.Map ? v : undefined;
}

export function observeBlocks(doc: Y.Doc, root: BlockRoot, fn: () => void): () => void {
  const m = doc.getMap(root);
  m.observeDeep(fn);
  return () => m.unobserveDeep(fn);
}
