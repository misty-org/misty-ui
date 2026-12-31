// SPDX-License-Identifier: Apache-2.0

// Blocks placed after a database. Loaded on demand.
import type { Editor, JSONContent } from "@tiptap/core";

/** Inserts `node` right after the first `type` node whose `attr` is `id` (else at the end). */
function placeAfter(editor: Editor, type: string, attr: string, id: string, node: JSONContent) {
  let pos = -1;
  editor.state.doc.descendants((n, p) => {
    if (pos >= 0) return false;
    if (n.type.name === type && n.attrs[attr] === id) {
      const $at = editor.state.doc.resolve(p);
      pos = $at.parent.type.name === "row" ? $at.after() : p + n.nodeSize;
      return false;
    }
    return true;
  });
  // A page's blocks stand in rows.
  const block = editor.schema.nodes.row ? { type: "row", content: [node] } : node;
  editor.chain().insertContentAt(pos >= 0 ? pos : editor.state.doc.content.size, block).run();
}

export const chartFromDb = (editor: Editor, dbId: string) =>
  placeAfter(editor, "database", "dbId", dbId, { type: "chart", attrs: { kind: "bar", src: "db", dbId, agg: "count" } });
