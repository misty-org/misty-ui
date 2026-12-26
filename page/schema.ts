// What a page is made of: a tree of rows. A row holds one thing (a line of text, a table, a
// picture, columns, a file of the Library) and any number of rows under it. Node and attribute
// names are part of the file format: never rename them.
import { InputRule, Mark, Node, type AnyExtension } from "@tiptap/core";
import { Bold } from "@tiptap/extension-bold";
import { Code } from "@tiptap/extension-code";
import { Italic } from "@tiptap/extension-italic";
import { Paragraph } from "@tiptap/extension-paragraph";
import { Strike } from "@tiptap/extension-strike";
import { Text } from "@tiptap/extension-text";
import { Underline } from "@tiptap/extension-underline";
import { TextSelection } from "@tiptap/pm/state";
import { CanvasLink } from "../canvas/editor/editor/canvaslink";
import { DateMention } from "../canvas/editor/editor/inline";
import { LinkMark, mentionNode } from "../canvas/editor/editor/link";
import {
  Board,
  Bookmark,
  CanvasCodeBlock,
  CanvasImage,
  Chart,
  CommentMark,
  Database,
  Embed,
  FileAttachment,
  Spreadsheet,
} from "../canvas/editor/editor/nodes";
import { TableNodes } from "../canvas/editor/editor/table";
import { colorOf } from "../canvas/editor/lib/people";
import { blank, rowAt } from "./rows";

export type Kind =
  "text" | "heading" | "bullet" | "number" | "todo" | "toggle" | "quote" | "callout";

export interface LineAttrs {
  kind: Kind;
  level: number;
  checked: boolean;
  open: boolean;
  emoji: string;
}

/** The Yjs fragment a page's blocks live in. Older canvases keep their text in `content`. */
export const PAGE_FIELD = "page";

/** The colors of a block or of words; each also comes as `<color>_bg`. */
export const HUES = ["gray", "orange", "amber", "green", "blue", "violet", "pink", "red"] as const;

const data = (name: string, fallback: string | number) => ({
  default: fallback,
  parseHTML: (el: HTMLElement) => {
    const value = el.getAttribute(`data-${name}`);
    if (value === null) return fallback;
    return typeof fallback === "number" ? Number(value) || fallback : value;
  },
  renderHTML: (attrs: Record<string, unknown>) =>
    attrs[name] === fallback ? {} : { [`data-${name}`]: String(attrs[name]) },
});
const flag = (name: string, fallback: boolean) => ({
  default: fallback,
  parseHTML: (el: HTMLElement) =>
    el.hasAttribute(`data-${name}`) ? el.getAttribute(`data-${name}`) === "true" : fallback,
  renderHTML: (attrs: Record<string, unknown>) => ({ [`data-${name}`]: String(!!attrs[name]) }),
});

const Doc = Node.create({ name: "doc", topNode: true, content: "row+" });

const Row = Node.create({
  name: "row",
  content: "(line | lead) row*",
  defining: true,
  addAttributes: () => ({
    color: data("color", ""),
    // Given the first time someone links to the block.
    id: {
      default: null,
      keepOnSplit: false,
      parseHTML: (el: HTMLElement) => el.getAttribute("data-id"),
      renderHTML: (attrs: Record<string, unknown>) => (attrs.id ? { "data-id": attrs.id } : {}),
    },
  }),
  parseHTML: () => [{ tag: "div[data-row]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    { ...HTMLAttributes, "data-row": "", class: "n-row" },
    0,
  ],
});

const Line = Node.create({
  name: "line",
  content: "inline*",
  defining: true,
  addAttributes: () => ({
    kind: data("kind", "text"),
    level: data("level", 1),
    checked: flag("checked", false),
    open: flag("open", true),
    emoji: data("emoji", ""),
  }),
  parseHTML: () => [{ tag: "div[data-line]", contentElement: ".n-text" }, { tag: "p[data-line]" }],
  renderHTML: ({ node, HTMLAttributes }) => [
    "div",
    {
      ...HTMLAttributes,
      "data-line": "",
      "data-kind": node.attrs.kind,
      "data-level": node.attrs.level,
      class: "n-line",
    },
    [
      "span",
      { class: "n-mark", contenteditable: "false" },
      node.attrs.kind === "callout" ? node.attrs.emoji || "💡" : "",
    ],
    ["div", { class: "n-text" }, 0],
  ],
  addInputRules() {
    const turn = (find: RegExp, attrs: (match: RegExpMatchArray) => Partial<LineAttrs>) =>
      new InputRule({
        find,
        handler: ({ state, range, match }) => {
          const $at = state.doc.resolve(range.from);
          if ($at.parent.type.name !== "line") return null;
          state.tr.delete(range.from, range.to).setNodeMarkup($at.before(), undefined, {
            ...$at.parent.attrs,
            kind: "text",
            ...attrs(match),
          });
        },
      });
    return [
      turn(/^(#{1,3})\s$/, (match) => ({ kind: "heading", level: match[1].length })),
      turn(/^[-*+]\s$/, () => ({ kind: "bullet" })),
      turn(/^\d+[.)]\s$/, () => ({ kind: "number" })),
      turn(/^\[( |x)?\]\s$/, (match) => ({ kind: "todo", checked: match[1] === "x" })),
      turn(/^>\s$/, () => ({ kind: "toggle", open: true })),
      turn(/^["“]\s$/, () => ({ kind: "quote" })),
      new InputRule({
        find: /^---$/,
        handler: ({ state, range }) => {
          const row = rowAt(state.doc.resolve(range.from));
          if (!row || row.node.childCount > 1) return null;
          state.tr.replaceWith(row.pos, row.pos + row.node.nodeSize, [
            state.schema.nodes.row.create(null, state.schema.nodes.divider.create()),
            blank(state.schema),
          ]);
          state.tr.setSelection(TextSelection.create(state.tr.doc, row.pos + 5));
        },
      }),
    ];
  },
});

const Columns = Node.create({
  name: "columns",
  group: "lead",
  content: "column+",
  addAttributes: () => ({
    // Whole percents, one per column ("30,70"); none means equal widths.
    widths: {
      default: null,
      parseHTML: (el: HTMLElement) => el.getAttribute("data-widths"),
      renderHTML: (attrs: Record<string, unknown>) => {
        const template = widthsOf(attrs.widths)
          .map((width) => `minmax(0,${width}fr)`)
          .join(" ");
        return template
          ? { "data-widths": String(attrs.widths), style: `grid-template-columns:${template}` }
          : {};
      },
    },
  }),
  parseHTML: () => [{ tag: "div[data-columns]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    { ...HTMLAttributes, "data-columns": "", class: "n-cols" },
    0,
  ],
});
export const widthsOf = (value: unknown): number[] =>
  String(value ?? "")
    .split(",")
    .map(Number)
    .filter((width) => width > 0);

const Column = Node.create({
  name: "column",
  content: "row+",
  isolating: true,
  parseHTML: () => [{ tag: "div[data-column]" }],
  renderHTML: () => ["div", { "data-column": "", class: "n-col" }, 0],
});

const Divider = Node.create({
  name: "divider",
  group: "lead",
  atom: true,
  selectable: false,
  parseHTML: () => [{ tag: "hr" }],
  renderHTML: () => ["div", { class: "n-divider" }, ["hr"]],
});

/** The color of a run of words, or the color behind it. */
export const Tint = Mark.create({
  name: "tint",
  addAttributes: () => ({ color: data("color", "") }),
  parseHTML: () => [{ tag: "span[data-tint]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "span",
    { ...HTMLAttributes, "data-tint": "", class: "n-tint" },
    0,
  ],
});

/** Something from the Library shown inside this page: a page, a doc, a sheet, slides, a whiteboard. */
export const FileNode = Node.create({
  name: "file",
  group: "lead",
  atom: true,
  selectable: false,
  addAttributes: () => ({
    fileId: {
      default: "",
      parseHTML: (el: HTMLElement) => el.getAttribute("data-file") ?? "",
      renderHTML: (attrs: Record<string, unknown>) => ({ "data-file": attrs.fileId }),
    },
  }),
  parseHTML: () => [{ tag: 'div[data-type="file"]' }],
  renderHTML: ({ HTMLAttributes }) => ["div", { ...HTMLAttributes, "data-type": "file" }],
});

/** A formula, written in TeX. */
export const MathNode = Node.create({
  name: "math",
  group: "lead",
  atom: true,
  selectable: false,
  addAttributes: () => ({ tex: data("tex", "") }),
  parseHTML: () => [{ tag: 'div[data-type="math"]' }],
  renderHTML: ({ HTMLAttributes }) => ["div", { ...HTMLAttributes, "data-type": "math" }],
});

/** Canvas's own blocks, each standing alone in a row. The row is what is picked and dragged. */
const alone = { group: "lead", draggable: false, selectable: false } as const;

/** Every node and mark of a page, for the editor and for reading and writing pages without one. */
export function pageSchema(
  views: AnyExtension[] = [FileNode, MathNode, CanvasLink],
): AnyExtension[] {
  const [Table, ...cells] = TableNodes;
  return [
    Doc,
    Row,
    Line,
    Paragraph,
    Text,
    Columns,
    Column,
    Divider,
    Bold,
    Italic,
    Underline,
    Strike,
    Code,
    LinkMark,
    Tint,
    CommentMark,
    mentionNode(colorOf),
    DateMention,
    CanvasCodeBlock.extend({ group: "lead" }),
    Table.extend({ group: "lead" }),
    ...cells,
    CanvasImage.extend(alone),
    Database.extend(alone),
    Board.extend(alone),
    Spreadsheet.extend(alone),
    Chart.extend(alone),
    Bookmark.extend(alone),
    Embed.extend(alone),
    FileAttachment.extend(alone),
    ...views,
  ];
}
