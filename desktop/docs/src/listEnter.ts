// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";

export interface ListEnterEd {
  readonly doc: WasmDocument | null;
  readonly selection: { focus: { node: string } } | null;
  hasRange(): boolean | null;
  runToolbarEdit(
    edit: (startNode: string, startOffset: number, endNode: string, endOffset: number) => EditResult,
    options?: { paragraphLevel?: boolean },
  ): unknown;
}

export async function exitEmptyListItem(ed: ListEnterEd): Promise<boolean> {
  if (!ed.selection || ed.hasRange()) return false;
  const node = ed.selection.focus.node;
  const listKind = ed.doc!.listStyleAt(node);
  if (!listKind || ed.doc!.paragraphLength(node) !== 0) return false;
  const level = ed.doc!.listLevelAt?.(node) ?? 0;
  await ed.runToolbarEdit(
    (a, b, c, d) => (level > 0 ? ed.doc!.adjustListLevel(a, b, c, d, -1) : ed.doc!.toggleList(a, b, c, d, listKind)),
    { paragraphLevel: true },
  );
  return true;
}
