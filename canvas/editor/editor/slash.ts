// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// What the insert menu's commands do, and "Turn into".
import type { Editor, JSONContent, Range } from "@tiptap/core";
import { insertUploads } from "../lib/uploads";
import { datePickStore, isoDate } from "./inline";
import { tableJSON } from "./table";
import { loadBoard, loadDatabase, loadSheet } from "./blockdata";
import { bridge, docOf } from "../lib/bridge";
import { bookmarkNode, hostOf, resolveEmbed } from "../lib/embeds";
import { markPending } from "../lib/unfurl";
import { openImport } from "../lib/importflag";

export interface SlashItem {
  id: string;
  run(editor: Editor, range: Range | null): void;
}

/** Like insertBlock, for blocks whose data model loads on demand: the slash text goes now, the block when ready. */
function insertLater(editor: Editor, range: Range | null, make: () => Promise<JSONContent | JSONContent[]>) {
  if (range) editor.chain().focus().deleteRange(range).run();
  make()
    .then((node) => editor.chain().focus().insertContent(node).run())
    .catch(() => bridge.env.toast("That block couldn't load. Check your connection and try again."));
}

/** Replaces the current (empty) block or inserts after it. */
export function insertBlock(editor: Editor, range: Range | null, node: JSONContent | JSONContent[]) {
  const c = editor.chain().focus();
  if (range) c.deleteRange(range);
  c.insertContent(node).run();
}

const setBlock = (editor: Editor, range: Range | null, fn: (c: ReturnType<Editor["chain"]>) => ReturnType<Editor["chain"]>) => {
  let c = editor.chain().focus();
  if (range) c = c.deleteRange(range);
  fn(c).run();
};

export const SLASH: SlashItem[] = [
  { id: "p", run: (e, r) => setBlock(e, r, (c) => c.setParagraph()) },
  { id: "h1", run: (e, r) => setBlock(e, r, (c) => c.setHeading({ level: 1 })) },
  { id: "h2", run: (e, r) => setBlock(e, r, (c) => c.setHeading({ level: 2 })) },
  { id: "h3", run: (e, r) => setBlock(e, r, (c) => c.setHeading({ level: 3 })) },
  { id: "todo", run: (e, r) => setBlock(e, r, (c) => c.toggleTaskList()) },
  { id: "bul", run: (e, r) => setBlock(e, r, (c) => c.toggleBulletList()) },
  { id: "num", run: (e, r) => setBlock(e, r, (c) => c.toggleOrderedList()) },
  {
    id: "toggle",
    run: (e, r) => {
      insertBlock(e, r, { type: "toggle", attrs: { open: true }, content: [{ type: "toggleSummary" }, { type: "toggleContent", content: [{ type: "paragraph" }] }] });
      // insertContent leaves the cursor in the body; start typing in the summary instead.
      const $f = e.state.selection.$from;
      for (let d = $f.depth; d > 0; d--)
        if ($f.node(d).type.name === "toggle") {
          e.commands.setTextSelection($f.before(d) + 2);
          break;
        }
    },
  },
  { id: "quote", run: (e, r) => setBlock(e, r, (c) => c.setParagraph().toggleBlockquote()) },
  { id: "divider", run: (e, r) => setBlock(e, r, (c) => c.setHorizontalRule()) },
  {
    id: "csv",
    run: (e, r) => {
      if (r) e.chain().focus().deleteRange(r).run();
      bridge.importCsv((csv) => insertLater(e, null, async () => [{ type: "database", attrs: { dbId: (await loadDatabase()).importCsvToDatabase(docOf(e), csv) } }, { type: "paragraph" }]));
    },
  },
  {
    id: "sheet",
    run: (e, r) => insertLater(e, r, async () => [{ type: "spreadsheet", attrs: { sheetId: (await loadSheet()).createSheetBlock(docOf(e))[0] } }, { type: "paragraph" }]),
  },
  // SHEET-06 (4h): a linked chart; its panel picks a sheet range or a database.
  { id: "chart", run: (e, r) => insertBlock(e, r, [{ type: "chart", attrs: { kind: "bar" } }, { type: "paragraph" }]) },
  { id: "table", run: (e, r) => {
      insertBlock(e, r, [tableJSON(3, 3), { type: "paragraph" }]);
      // Start typing in the first header cell, not on the line below the table.
      let at = -1;
      e.state.doc.nodesBetween(0, e.state.selection.from, (n, pos) => {
        if (n.type.name === "table" && pos + n.nodeSize <= e.state.selection.from) at = pos;
      });
      if (at >= 0) e.commands.setTextSelection(at + 4);
    },
  },
  {
    id: "image",
    run: (e, r) => insertBlock(e, r, [{ type: "image", attrs: { src: "", alt: "", caption: "" } }, { type: "paragraph" }]),
  },
  {
    id: "file",
    run: (e, r) => {
      if (r) e.chain().focus().deleteRange(r).run();
      bridge.pickFile("*/*", (f) => insertUploads(e, [f], undefined, "file"));
    },
  },
  {
    id: "date",
    run: (e, r) => {
      const at = r ? r.from : e.state.selection.from;
      const ch = e.chain().focus();
      if (r) ch.deleteRange(r);
      ch.insertContent([{ type: "dateMention", attrs: { date: isoDate(new Date()) } }, { type: "text", text: " " }]).run();
      datePickStore.set(at);
    },
  },
  {
    id: "link",
    run: (e, r) => {
      if (r) e.chain().focus().deleteRange(r).run();
      bridge.promptUrl("bookmark", (url) => {
        markPending(url);
        e.chain().focus().insertContent([bookmarkNode(url), { type: "paragraph" }]).run();
      });
    },
  },
  {
    id: "embed",
    run: (e, r) => {
      if (r) e.chain().focus().deleteRange(r).run();
      bridge.promptUrl("embed", (url) => {
        const info = resolveEmbed(url);
        e.chain().focus().insertContent([{ type: "embed", attrs: { provider: info?.provider ?? "", url, title: hostOf(url) } }, { type: "paragraph" }]).run();
      });
    },
  },
  { id: "code", run: (e, r) => setBlock(e, r, (c) => c.setCodeBlock()) },
  {
    id: "board",
    run: (e, r) => insertLater(e, r, async () => [{ type: "board", attrs: { boardId: (await loadBoard()).createBoard(docOf(e), "blank") } }, { type: "paragraph" }]),
  },
  { id: "cols", run: (e, r) => insertBlock(e, r, columnsJSON(2)) },
  { id: "cols3", run: (e, r) => insertBlock(e, r, columnsJSON(3)) },
];

/** `n` empty columns, caret in the first. */
export function columnsJSON(n: number): JSONContent {
  return { type: "columns", content: Array.from({ length: n }, () => ({ type: "column", content: [{ type: "paragraph" }] })) };
}

SLASH.push({
  id: "import",
  run: (e, r) => {
    if (r) e.chain().focus().deleteRange(r).run();
    openImport();
  },
});

// ---------- turn into ----------

export const TURN: [id: string, icon: string, label: string][] = [
  ["p", "type", "Text"],
  ["h1", "heading-1", "Heading 1"],
  ["h2", "heading-2", "Heading 2"],
  ["h3", "heading-3", "Heading 3"],
  ["todo", "list-todo", "Checklist"],
  ["bul", "list", "Bulleted list"],
  ["num", "list-ordered", "Numbered list"],
  ["quote", "text-quote", "Quote"],
  ["callout", "info", "Callout"],
];

/** Which TURN id describes a top-level block node. */
export function kindOfNode(node: { type: { name: string }; attrs: Record<string, unknown> }): string {
  switch (node.type.name) {
    case "taskList":
      return "todo";
    case "bulletList":
      return "bul";
    case "orderedList":
      return "num";
    case "blockquote":
      return "quote";
    case "callout":
      return "callout";
    case "heading":
      return "h" + String(node.attrs.level ?? 1);
    default:
      return "p";
  }
}

/** Which TURN id describes the block at the selection. */
export function currentKind(editor: Editor): string {
  if (editor.isActive("taskList")) return "todo";
  if (editor.isActive("bulletList")) return "bul";
  if (editor.isActive("orderedList")) return "num";
  if (editor.isActive("blockquote")) return "quote";
  if (editor.isActive("callout")) return "callout";
  for (const l of [1, 2, 3]) if (editor.isActive("heading", { level: l })) return "h" + l;
  return "p";
}

export function turnInto(editor: Editor, kind: string) {
  // Normalise to a plain paragraph first, then apply the target.
  let c = editor.chain().focus();
  const cur = currentKind(editor);
  if (cur === kind) return;
  if (cur === "todo") c = c.toggleTaskList();
  else if (cur === "bul") c = c.toggleBulletList();
  else if (cur === "num") c = c.toggleOrderedList();
  else if (cur === "quote") c = c.lift("blockquote");
  else if (cur === "callout") c = c.lift("callout");
  c = c.setParagraph();
  switch (kind) {
    case "h1":
    case "h2":
    case "h3":
      c = c.setHeading({ level: Number(kind[1]) as 1 | 2 | 3 });
      break;
    case "todo":
      c = c.toggleTaskList();
      break;
    case "bul":
      c = c.toggleBulletList();
      break;
    case "num":
      c = c.toggleOrderedList();
      break;
    case "quote":
      c = c.toggleBlockquote();
      break;
    case "callout":
      c = c.wrapIn("callout", { tone: "blue", icon: "lightbulb" });
      break;
  }
  c.run();
}
