// From the older canvas's blocks to a page's rows and back. A canvas opened for the first time
// becomes a page; exports and Markdown go through the same blocks the canvas used.
import type { JSONContent } from "@tiptap/core";
import type { LineAttrs } from "./schema";

const EMOJI: Record<string, string> = {
  lightbulb: "💡",
  info: "ℹ️",
  target: "🎯",
  "triangle-alert": "⚠️",
  sparkles: "✨",
  clock: "⏰",
  calendar: "📅",
  flag: "🚩",
  star: "⭐",
  "map-pin": "📍",
};
const ICONS = Object.fromEntries(Object.entries(EMOJI).map(([icon, emoji]) => [emoji, icon]));
const hueOf = (tone: unknown) => (tone === "purple" ? "violet" : String(tone ?? "gray"));
const toneOf = (color: string) => {
  const hue = color.replace(/_bg$/, "");
  return hue === "violet" ? "purple" : hue === "orange" ? "amber" : hue;
};

/* ---------- Canvas to page ---------- */

const ALONE = new Set([
  "image",
  "database",
  "board",
  "spreadsheet",
  "chart",
  "bookmark",
  "embed",
  "fileAttachment",
  "codeBlock",
]);

function words(content: JSONContent[] | undefined): JSONContent[] {
  const out: JSONContent[] = [];
  for (const node of content ?? []) {
    const marks = (node.marks ?? []).flatMap((mark) => {
      if (mark.type === "textColor") {
        return mark.attrs?.color ? [{ type: "tint", attrs: { color: hueOf(mark.attrs.color) } }] : [];
      }
      if (mark.type === "highlight") return [{ type: "tint", attrs: { color: "amber_bg" } }];
      return [mark];
    });
    const one = marks.filter(
      (mark, index) => marks.findIndex((other) => other.type === mark.type) === index || mark.type === "commentMark",
    );
    const { marks: _marks, ...rest } = node;
    const next = one.length ? { ...rest, marks: one } : rest;
    const last = out[out.length - 1];
    const text = node.type === "hardBreak" ? { type: "text", text: "\n" } : next;
    const joins =
      text.type === "text" &&
      last?.type === "text" &&
      JSON.stringify(last.marks ?? []) === JSON.stringify("marks" in text ? text.marks : []);
    if (joins) last.text = `${last.text ?? ""}${text.text ?? ""}`;
    else out.push({ ...text });
  }
  return out;
}

const row = (
  lead: JSONContent,
  under: JSONContent[] = [],
  attrs: { color?: string; id?: unknown } = {},
): JSONContent => ({
  type: "row",
  attrs: { color: attrs.color ?? "", id: (attrs.id as string | null) ?? null },
  content: [lead, ...under],
});
const line = (attrs: Partial<LineAttrs>, content?: JSONContent[]): JSONContent => {
  const text = words(content);
  return { type: "line", attrs, ...(text.length ? { content: text } : {}) };
};

const isText = (node: JSONContent | undefined) =>
  node?.type === "paragraph" || node?.type === "heading";
const without = (attrs: Record<string, unknown> | undefined, name: string) => {
  const { [name]: _gone, ...rest } = attrs ?? {};
  return rest;
};

/** A line made of a block's first text, with everything else it held under it. */
function under(attrs: Partial<LineAttrs>, node: JSONContent, color = ""): JSONContent {
  const [first, ...rest] = node.content ?? [];
  const own = isText(first);
  return row(
    line(attrs, own ? first?.content : undefined),
    rows(own ? rest : (node.content ?? [])),
    { color, id: node.attrs?.blockId },
  );
}

function cell(node: JSONContent): JSONContent {
  const lines: JSONContent[] = [];
  const walk = (blocks: JSONContent[]) => {
    for (const block of blocks) {
      if (isText(block) || block.type === "toggleSummary") {
        const content = words(block.content);
        lines.push({ type: "paragraph", ...(content.length ? { content } : {}) });
      } else if (block.type === "codeBlock") {
        lines.push({ type: "paragraph", ...(block.content ? { content: block.content } : {}) });
      } else walk(block.content ?? []);
    }
  };
  walk(node.content ?? []);
  return {
    type: node.type,
    attrs: without(node.attrs, "blockId"),
    content: lines.length ? lines : [{ type: "paragraph" }],
  };
}

function rows(blocks: JSONContent[]): JSONContent[] {
  return blocks.flatMap((node): JSONContent[] => {
    const id = node.attrs?.blockId;
    switch (node.type) {
      case "paragraph":
        return [row(line({ kind: "text" }, node.content), [], { id })];
      case "heading":
        return [
          row(line({ kind: "heading", level: Number(node.attrs?.level) || 1 }, node.content), [], {
            id,
          }),
        ];
      case "bulletList":
        return (node.content ?? []).map((item) => under({ kind: "bullet" }, item));
      case "orderedList":
        return (node.content ?? []).map((item) => under({ kind: "number" }, item));
      case "taskList":
        return (node.content ?? []).map((item) =>
          under({ kind: "todo", checked: !!item.attrs?.checked }, item),
        );
      case "blockquote":
        return [under({ kind: "quote" }, node)];
      case "callout": {
        const emoji = EMOJI[String(node.attrs?.icon)] ?? "💡";
        return [under({ kind: "callout", emoji }, node, `${hueOf(node.attrs?.tone)}_bg`)];
      }
      case "toggle": {
        const [summary, body] = node.content ?? [];
        const attrs = { kind: "toggle", open: node.attrs?.open !== false } as const;
        return [row(line(attrs, summary?.content), rows(body?.content ?? []), { id })];
      }
      case "columns": {
        const columns = (node.content ?? []).map((column) => {
          const title = String(column.attrs?.title ?? "").trim();
          const head = title
            ? [row(line({ kind: "heading", level: 3 }, [{ type: "text", text: title }]))]
            : [];
          const inside = [...head, ...rows(column.content ?? [])];
          return { type: "column", content: inside.length ? inside : [row(line({ kind: "text" }))] };
        });
        if (columns.length < 2) return columns.flatMap((column) => column.content);
        const widths = node.attrs?.widths ?? null;
        return [row({ type: "columns", attrs: { widths }, content: columns }, [], { id })];
      }
      case "horizontalRule":
        return [row({ type: "divider" }, [], { id })];
      case "table":
        return [
          row(
            {
              type: "table",
              content: (node.content ?? []).map((line) => ({
                type: "tableRow",
                content: (line.content ?? []).map(cell),
              })),
            },
            [],
            { id },
          ),
        ];
      default:
        if (node.type && ALONE.has(node.type)) {
          const { blockId: _id, ...attrs } = node.attrs ?? {};
          const lead = { type: node.type, attrs, ...(node.content ? { content: node.content } : {}) };
          return [row(lead, [], { id })];
        }
        return node.content ? rows(node.content) : [];
    }
  });
}

/** A canvas's blocks as a page. Always the same page for the same blocks. */
export function canvasToPage(doc: JSONContent): JSONContent {
  const blocks = [...(doc.content ?? [])];
  // The canvas always kept an empty line at its end.
  const last = blocks[blocks.length - 1];
  if (blocks.length > 1 && last?.type === "paragraph" && !last.content?.length) blocks.pop();
  const content = rows(blocks);
  return { type: "doc", content: content.length ? content : [row(line({ kind: "text" }))] };
}

/* ---------- Page to canvas ---------- */

export interface PageNames {
  /** The current title of something in the Library. */
  file(id: string): string;
}

const tinted = (content: JSONContent[] | undefined): JSONContent[] | undefined =>
  content?.map((node) => ({
    ...node,
    ...(node.marks
      ? {
          marks: node.marks.map((mark) => {
            if (mark.type !== "tint") return mark;
            const color = String(mark.attrs?.color ?? "");
            return color.endsWith("_bg")
              ? { type: "highlight" }
              : { type: "textColor", attrs: { color: toneOf(color) } };
          }),
        }
      : {}),
  }));

function blocks(list: JSONContent[], names: PageNames): JSONContent[] {
  const out: JSONContent[] = [];
  const item = (into: string, content: JSONContent[], type: string, attrs = {}) => {
    const last = out[out.length - 1];
    const one = { type, attrs, content };
    if (last?.type === into) last.content!.push(one);
    else out.push({ type: into, content: [one] });
  };
  for (const each of list) {
    const [lead, ...rest] = each.content ?? [];
    if (!lead) continue;
    const id = each.attrs?.id ? { blockId: each.attrs.id } : {};
    const below = blocks(rest, names);
    const attrs = (lead.attrs ?? {}) as Partial<LineAttrs> & Record<string, unknown>;
    if (lead.type === "line") {
      const content = tinted(lead.content);
      const text: JSONContent = { type: "paragraph", ...(content?.length ? { content } : {}) };
      switch (attrs.kind) {
        case "heading":
          out.push({ ...text, type: "heading", attrs: { level: attrs.level ?? 1, ...id } }, ...below);
          break;
        case "bullet":
          item("bulletList", [text, ...below], "listItem", id);
          break;
        case "number":
          item("orderedList", [text, ...below], "listItem", id);
          break;
        case "todo":
          item("taskList", [text, ...below], "taskItem", { checked: !!attrs.checked, ...id });
          break;
        case "toggle":
          out.push({
            type: "toggle",
            attrs: { open: attrs.open !== false, ...id },
            content: [
              { type: "toggleSummary", ...(content?.length ? { content } : {}) },
              { type: "toggleContent", content: below.length ? below : [{ type: "paragraph" }] },
            ],
          });
          break;
        case "quote":
          out.push({ type: "blockquote", attrs: id, content: [text, ...below] });
          break;
        case "callout": {
          const color = String(each.attrs?.color ?? "");
          const lines = below.filter((block) => block.type === "paragraph");
          out.push(
            {
              type: "callout",
              attrs: { tone: color ? toneOf(color) : "gray", icon: ICONS[attrs.emoji ?? ""] ?? "lightbulb", ...id },
              content: [text, ...lines],
            },
            ...below.filter((block) => block.type !== "paragraph"),
          );
          break;
        }
        default:
          out.push({ ...text, attrs: id }, ...below);
      }
      continue;
    }
    if (lead.type === "columns") {
      out.push({
        type: "columns",
        attrs: { widths: attrs.widths ?? null, ...id },
        content: (lead.content ?? []).map((column) => {
          const inside = blocks(column.content ?? [], names);
          return { type: "column", content: inside.length ? inside : [{ type: "paragraph" }] };
        }),
      });
    } else if (lead.type === "divider") out.push({ type: "horizontalRule", attrs: id });
    else if (lead.type === "file") {
      const fileId = String(attrs.fileId ?? "");
      const link = { type: "canvasLink", attrs: { fileId, label: names.file(fileId) } };
      out.push({ type: "paragraph", attrs: id, content: [link] });
    } else if (lead.type === "math") {
      const text = { type: "text", text: `$$${String(attrs.tex ?? "")}$$` };
      out.push({ type: "paragraph", attrs: id, content: [text] });
    } else if (lead.type === "table") {
      const content = (lead.content ?? []).map((line) => ({
        ...line,
        content: (line.content ?? []).map((one) => ({
          ...one,
          content: (one.content ?? []).map((text) => ({ ...text, content: tinted(text.content) })),
        })),
      }));
      out.push({ ...lead, content });
    } else out.push({ ...lead, attrs: { ...attrs, ...id } });
    out.push(...below);
  }
  return out;
}

/** A page as the canvas's blocks, which the exports and Markdown know. */
export function pageToCanvas(doc: JSONContent, names: PageNames): JSONContent {
  const content = blocks(doc.content ?? [], names);
  return { type: "doc", content: content.length ? content : [{ type: "paragraph" }] };
}

/* ---------- Page to words ---------- */

const wordsOf = (node: JSONContent, names: PageNames): string => {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "mention") return `@${String(node.attrs?.label ?? node.attrs?.id ?? "")}`;
  if (node.type === "dateMention") return String(node.attrs?.date ?? "");
  if (node.type === "canvasLink") {
    return names.file(String(node.attrs?.fileId ?? "")) || String(node.attrs?.label ?? "");
  }
  return (node.content ?? []).map((child) => wordsOf(child, names)).join("");
};

/** Rows as plain text, for the clipboard, covers and search. */
export function rowsText(list: JSONContent[], names: PageNames, depth = 0): string {
  const pad = "  ".repeat(depth);
  let count = 0;
  return list
    .map((each) => {
      const [lead, ...rest] = each.content ?? [];
      const kind = lead?.type === "line" ? String(lead.attrs?.kind ?? "text") : "";
      count = kind === "number" ? count + 1 : 0;
      const mark =
        kind === "bullet"
          ? "- "
          : kind === "number"
            ? `${count}. `
            : kind === "todo"
              ? `[${lead?.attrs?.checked ? "x" : " "}] `
              : "";
      let text = "";
      if (lead?.type === "columns") {
        text = (lead.content ?? [])
          .map((column) => rowsText(column.content ?? [], names, depth))
          .join("\n");
      } else if (lead?.type === "table") {
        text = (lead.content ?? [])
          .map((line) => (line.content ?? []).map((one) => wordsOf(one, names)).join("\t"))
          .join("\n");
      } else if (lead?.type === "divider") text = `${pad}---`;
      else if (lead?.type === "file") text = pad + names.file(String(lead.attrs?.fileId ?? ""));
      else if (lead?.type === "math") text = pad + String(lead.attrs?.tex ?? "");
      else if (lead?.type === "bookmark" || lead?.type === "embed") {
        text = pad + String(lead.attrs?.url ?? "");
      } else if (lead?.type === "fileAttachment") text = pad + String(lead.attrs?.name ?? "");
      else if (lead?.type === "image") {
        text = pad + String(lead.attrs?.caption || lead.attrs?.alt || "");
      } else if (lead) text = pad + mark + wordsOf(lead, names).replaceAll("\n", `\n${pad}`);
      return [text, rest.length ? rowsText(rest, names, depth + 1) : ""].filter(Boolean).join("\n");
    })
    .join("\n");
}
