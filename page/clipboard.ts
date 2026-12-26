// What pasting, copying and dropping do on a page. Anything from outside is read as the older
// canvas's blocks and then turned into rows, so lists, tables and headings keep their shape.
import { Extension, getSchema, type Editor, type JSONContent } from "@tiptap/core";
import { DOMParser, DOMSerializer, Fragment, Slice, type Node as PMNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import { canvasNodes } from "../canvas/editor/editor/extensions";
import { insertUploads } from "../canvas/editor/lib/uploads";
import { createStore } from "../canvas/editor/lib/store";
import { canvasToPage, pageToCanvas, rowsText, type PageNames } from "./convert";
import { caretNear, isBlankRow, picks, removeRows, rowAt } from "./rows";

let marked: typeof import("marked").marked | null = null;
/** Markdown is read on paste only once its reader is here; it is fetched after the page shows. */
export const loadMarkdown = () =>
  import("marked").then((module) => {
    marked = module.marked;
  });

let canvas: ReturnType<typeof getSchema> | null = null;
export const canvasSchema = () => (canvas ??= getSchema(canvasNodes()));

const box = (html: string) => new window.DOMParser().parseFromString(html, "text/html").body;

/** The rows an HTML document makes. */
export function htmlToRows(html: string | HTMLElement): JSONContent[] {
  const dom = typeof html === "string" ? box(html) : html;
  const json = DOMParser.fromSchema(canvasSchema()).parse(dom).toJSON() as JSONContent;
  return canvasToPage(json).content ?? [];
}
/** The same for Markdown, once its reader is here. */
export function readMarkdown(text: string): JSONContent[] {
  if (!marked) throw new Error("The Markdown reader isn't loaded.");
  return htmlToRows(marked.parse(text, { async: false, breaks: true }) as string);
}
export async function markdownToRows(text: string): Promise<JSONContent[]> {
  await loadMarkdown();
  return readMarkdown(text);
}

const looksLikeMarkdown = (text: string) =>
  /^(#{1,6} |[-*+] |\d+[.)] |> |```|\|.+\|)/m.test(text) ||
  /\*\*[^*\n]+\*\*|\[[^\]\n]+\]\(https?:[^)\s]+\)/.test(text);

/** Rows cut out of a selection can miss their first line; what is under them stands in. */
const repair = (rows: JSONContent[]): JSONContent[] =>
  rows.flatMap((row) => {
    if (row.type !== "row") return [];
    const [lead, ...under] = row.content ?? [];
    if (!lead) return [];
    if (lead.type === "row") return repair(row.content ?? []);
    return [{ ...row, content: [lead, ...repair(under)] }];
  });

const OWN = "data-misty-page";
/** Our own rows out of the clipboard, or null when they are someone else's. */
function ownRows(editor: Editor, dom: Element): PMNode[] | null {
  const json = dom.querySelector(`[${OWN}]`)?.getAttribute(OWN);
  if (!json) return null;
  try {
    const rows = (JSON.parse(json) as JSONContent[]).map((row) => editor.schema.nodeFromJSON(row));
    rows.forEach((row) => row.check());
    return rows.every((row) => row.type.name === "row") ? rows : null;
  } catch {
    return null;
  }
}

/** Ids stay with the block they name: a copy of one that is still on the page gets none. */
function withoutTaken(editor: Editor, rows: PMNode[]): PMNode[] {
  const taken = new Set<string>();
  editor.state.doc.descendants((node) => {
    if (node.attrs.id && node.type.name === "row") taken.add(String(node.attrs.id));
    return !node.isTextblock;
  });
  if (!taken.size) return rows;
  const walk = (node: PMNode): PMNode => {
    if (node.type.name !== "row" && node.type.name !== "columns" && node.type.name !== "column") {
      return node;
    }
    const inside: PMNode[] = [];
    node.forEach((child) => inside.push(walk(child)));
    const attrs = taken.has(String(node.attrs.id)) ? { ...node.attrs, id: null } : node.attrs;
    return node.type.create(attrs, inside, node.marks);
  };
  return rows.map(walk);
}

/** Puts pasted rows where the caret is: words go into the line, blocks after it. */
export function pasteRows(editor: Editor, pasted: PMNode[]): boolean {
  const { state } = editor;
  const rows = withoutTaken(editor, pasted);
  if (!rows.length) return false;
  const tr = state.tr;
  const pick = picks.getState(state);
  const done = (end: number) => {
    editor.view.dispatch(caretNear(tr, end, -1).setMeta(picks, null).scrollIntoView());
    return true;
  };
  if (pick) {
    tr.replaceWith(pick.from, pick.to, rows);
    return done(pick.from + Fragment.from(rows).size);
  }
  if (!state.selection.empty) tr.deleteSelection();
  const $at = tr.selection.$from;
  if ($at.parent.type.name !== "line") {
    const text = Fragment.from(rows).textBetween(0, Fragment.from(rows).size, "\n");
    if (!$at.parent.inlineContent || !text) return false;
    editor.view.dispatch(tr.insertText(text).scrollIntoView());
    return true;
  }
  const row = rowAt($at)!;
  const [first, ...rest] = rows;
  const lead = first.child(0);
  const plain = lead.type.name === "line" && first.childCount === 1;
  const words = plain && (lead.attrs.kind === "text" || (!rest.length && lead.content.size > 0));
  if (isBlankRow(row.node) && !(words && lead.attrs.kind === "text" && !rest.length)) {
    tr.replaceWith(row.pos, row.pos + row.node.nodeSize, rows);
    return done(row.pos + Fragment.from(rows).size);
  }
  if (!words) {
    const to = row.pos + row.node.nodeSize;
    tr.insert(to, rows);
    return done(to + Fragment.from(rows).size);
  }
  tr.insert($at.pos, lead.content);
  if (!rest.length) return done($at.pos + lead.content.size);
  const to = tr.mapping.slice(tr.steps.length - 1).map(row.pos + row.node.nodeSize);
  tr.insert(to, rest);
  return done(to + Fragment.from(rest).size);
}

/** A web address was pasted by itself: the editor offers what to make of it. */
export interface PastedLink {
  url: string;
  from: number;
  to: number;
}
export const pastedLink = createStore<PastedLink | null>(null);

/** Files as rows: at the row under the pointer, else where the caret is. */
export function addFiles(editor: Editor, files: File[], at?: number, kind?: "image" | "file") {
  return insertUploads(editor, files, undefined, kind, (nodes) => {
    const { state } = editor;
    const rows = nodes.map((node) => state.schema.nodeFromJSON({ type: "row", content: [node] }));
    const row = rowAt(at === undefined ? state.selection.$to : state.doc.resolve(at));
    const swap = at === undefined && !!row && isBlankRow(row.node);
    const to = row ? row.pos + row.node.nodeSize : state.doc.content.size;
    editor.view.dispatch(state.tr.replaceWith(swap ? row!.pos : to, to, rows).scrollIntoView());
  });
}

export const Clipboard = Extension.create<{ names: PageNames }>({
  name: "pageClipboard",
  priority: 900,
  addOptions: () => ({ names: { file: () => "" } }),
  addProseMirrorPlugins() {
    const editor = this.editor;
    const { names } = this.options;
    const slice = (rows: JSONContent[]) =>
      new Slice(Fragment.from(rows.map((row) => editor.schema.nodeFromJSON(row))), 0, 0);
    const parser = {
      parseSlice(dom: HTMLElement, options: object) {
        const own = ownRows(editor, dom);
        if (own) return new Slice(Fragment.from(own), 0, 0);
        if (dom.querySelector("[data-row], [data-line]")) {
          return DOMParser.fromSchema(editor.schema).parseSlice(dom, options);
        }
        return slice(htmlToRows(dom));
      },
    } as unknown as DOMParser;
    /** Rows go on the clipboard as they are for Misty, and as ordinary HTML for everyone else. */
    const copy = (event: ClipboardEvent, cut: boolean) => {
      const { state } = editor;
      const pick = picks.getState(state);
      const picked = pick ? state.doc.slice(pick.from, pick.to) : state.selection.content();
      const rows = repair((picked.content.toJSON() ?? []) as JSONContent[]);
      if (!event.clipboardData || !rows.length || (!pick && rows.length < 2)) return false;
      const schema = canvasSchema();
      const holder = document.createElement("div");
      holder.setAttribute(OWN, JSON.stringify(rows));
      const blocks = schema.nodeFromJSON(pageToCanvas({ type: "doc", content: rows }, names));
      holder.append(DOMSerializer.fromSchema(schema).serializeFragment(blocks.content));
      event.clipboardData.clearData();
      event.clipboardData.setData("text/html", holder.outerHTML);
      event.clipboardData.setData("text/plain", rowsText(rows, names));
      event.preventDefault();
      if (cut && editor.isEditable) {
        if (pick) removeRows(editor, pick);
        else editor.view.dispatch(state.tr.deleteSelection());
      }
      return true;
    };
    return [
      new Plugin({
        key: new PluginKey("pageClipboard"),
        props: {
          clipboardParser: parser,
          // Another editor's note on how its own blocks nest means nothing here.
          transformPastedHTML: (html) =>
            /data-(row|line)=/.test(html) ? html : html.replace(/ data-pm-slice="[^"]*"/g, ""),
          clipboardTextParser: (text, _context, plain) => {
            if (plain || !marked || !looksLikeMarkdown(text)) return null as unknown as Slice;
            return slice(htmlToRows(marked.parse(text, { async: false, breaks: true }) as string));
          },
          handleDOMEvents: {
            copy: (_view, event) => copy(event, false),
            cut: (_view, event) => copy(event, true),
          },
          handlePaste(view, event, slice) {
            if (!editor.isEditable) return false;
            const files = Array.from(event.clipboardData?.files ?? []);
            const html = event.clipboardData?.getData("text/html") ?? "";
            // A picture copied from a page comes with its HTML; a table from a spreadsheet comes
            // with a picture of itself, and there the table is what the person copied.
            if (files.length && !/<(table|p|li)\b/i.test(html)) return addFiles(editor, files);
            const { $from, empty } = view.state.selection;
            const text = event.clipboardData?.getData("text/plain")?.trim() ?? "";
            if ($from.parent.type.spec.code) return false;
            if (/^https?:\/\/\S+$/.test(text) && !picks.getState(view.state)) {
              if (!empty) return editor.chain().focus().setLink({ href: text }).run();
              if ($from.parent.type.name === "line") {
                const from = $from.pos;
                const link = view.state.schema.marks.link.create({ href: text });
                const tr = view.state.tr.insert(from, view.state.schema.text(text, [link]));
                tr.setSelection(TextSelection.create(tr.doc, from + text.length));
                view.dispatch(tr.removeStoredMark(link.type).scrollIntoView());
                pastedLink.set({ url: text, from, to: from + text.length });
                return true;
              }
            }
            const rows: PMNode[] = [];
            slice.content.forEach((node) => rows.push(node));
            if (!rows.length || rows.some((node) => node.type.name !== "row")) return false;
            const whole = repair(rows.map((row) => row.toJSON() as JSONContent));
            return pasteRows(editor, whole.map((row) => editor.schema.nodeFromJSON(row)));
          },
          handleDrop(view, event, _slice, moved) {
            const files = Array.from(event.dataTransfer?.files ?? []);
            if (moved || !files.length || !editor.isEditable) return false;
            event.preventDefault();
            const at = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
            return addFiles(editor, files, at ?? view.state.doc.content.size);
          },
        },
      }),
    ];
  },
});
