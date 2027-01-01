// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";

export interface TextCheckboxReplacement {
  start: number;
  end: number;
  text: string;
}

export function textCheckboxReplacement(text: string, offset: number): TextCheckboxReplacement | null {
  if (!Number.isInteger(offset) || offset < 0 || offset > 3) return null;
  if (!/^[☐☑☒](?:\s|$)/u.test(text)) return null;
  return { start: 0, end: 3, text: text[0] === "☐" ? "☒" : "☐" };
}

export function toggleTextCheckboxAt(
  doc: WasmDocument,
  node: string,
  offset: number | null | undefined,
  runEdit: (edit: () => EditResult) => unknown,
): boolean {
  if ((offset ?? 0) > 3) return false;
  const text = doc.copyText(node, 0, node, doc.paragraphLength(node));
  const replacement = textCheckboxReplacement(text, offset ?? 0);
  if (!replacement) return false;
  runEdit(() => doc.replaceSelection(node, replacement.start, node, replacement.end, replacement.text));
  return true;
}
