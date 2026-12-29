// What "/" and "@" offer, what a pasted link can become, and the list that shows them.
import { Extension, type Editor, type JSONContent } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Suggestion, type SuggestionProps } from "@tiptap/suggestion";
import { useEffect, useState, type MutableRefObject } from "react";
import { createPortal } from "react-dom";
import {
  CalendarDays,
  Code,
  Columns2,
  Columns3,
  Heading1,
  Heading2,
  Heading3,
  ImagePlus,
  Kanban,
  LayoutGrid,
  Lightbulb,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  ListTree,
  Minus,
  PanelTop,
  Paperclip,
  Quote,
  Sheet,
  Sigma,
  SquarePlay,
  Table2,
  Type,
  Upload,
} from "lucide-react";
import { loadDatabase } from "../canvas/editor/editor/blockdata";
import { addDays, dateLabel, datePickStore, isoDate } from "../canvas/editor/editor/inline";
import { tableJSON } from "../canvas/editor/editor/table";
import { docOf } from "../canvas/editor/lib/bridge";
import { bookmarkNode, hostOf, resolveEmbed } from "../canvas/editor/lib/embeds";
import { peopleRef } from "../canvas/editor/lib/people";
import { pickFile } from "../canvas/editor/lib/pickfile";
import { markPending } from "../canvas/editor/lib/unfurl";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  LibraryTypeIcon,
  SuggestionItem,
  SuggestionList,
  Text,
  notify,
  type MenuIcon,
} from "../src/index";
import { addFiles, pastedLink, type PastedLink } from "./clipboard";
import type { NewKind, PageHost } from "./host";
import { placeLine, placeRows, rowAt, type Range, type Turn } from "./rows";
import type { LineAttrs } from "./schema";

/* ---------- What a block can be ---------- */

export interface Choice {
  name: string;
  icon: MenuIcon;
  turn: Turn;
  keys?: string;
  words?: string;
}
const line = (attrs: Partial<LineAttrs>): Turn => ({ type: "line", attrs });
export const turns: Choice[] = [
  { name: "Text", icon: Type, turn: line({ kind: "text" }), words: "paragraph plain" },
  { name: "Heading 1", icon: Heading1, turn: line({ kind: "heading", level: 1 }), keys: "#", words: "h1 title" },
  { name: "Heading 2", icon: Heading2, turn: line({ kind: "heading", level: 2 }), keys: "##", words: "h2" },
  { name: "Heading 3", icon: Heading3, turn: line({ kind: "heading", level: 3 }), keys: "###", words: "h3" },
  { name: "Bulleted list", icon: List, turn: line({ kind: "bullet" }), keys: "-", words: "point ul" },
  { name: "Numbered list", icon: ListOrdered, turn: line({ kind: "number" }), keys: "1.", words: "ol steps" },
  { name: "To-do list", icon: ListTodo, turn: line({ kind: "todo", checked: false }), keys: "[]", words: "task checkbox" },
  { name: "Toggle", icon: ListTree, turn: line({ kind: "toggle" }), keys: ">", words: "fold collapse" },
  { name: "Callout", icon: Lightbulb, turn: line({ kind: "callout", emoji: "💡" }), words: "note box" },
  { name: "Quote", icon: Quote, turn: line({ kind: "quote" }), keys: '"', words: "cite" },
  { name: "Code", icon: Code, turn: { type: "codeBlock" }, keys: "```", words: "snippet" },
];

export interface Offer {
  group: string;
  name: string;
  icon: MenuIcon;
  keys?: string;
  words?: string;
  run(editor: Editor, at: Range): void;
}

const row = (lead: JSONContent): JSONContent => ({ type: "row", content: [lead] });
const put = (lead: () => JSONContent, stay = false) => (editor: Editor, at: Range) =>
  void placeRows(editor, at, [row(lead())], stay);

/** Puts a block that has to be made first where the "/" was, even when others type meanwhile. */
function later(editor: Editor, at: Range, make: () => Promise<JSONContent | null>, then?: () => void) {
  editor.view.dispatch(editor.state.tr.delete(at.from, at.to));
  let pos = at.from;
  const follow = ({ transaction }: { transaction: { mapping: { map(pos: number): number } } }) => {
    pos = transaction.mapping.map(pos);
  };
  editor.on("transaction", follow);
  void make()
    .then(
      (lead) => {
        if (!lead || editor.isDestroyed) return;
        placeRows(editor, { from: pos, to: pos }, [row(lead)]);
        then?.();
      },
      () => notify({ message: "That couldn’t be added. Try again.", tone: "error" }),
    )
    .finally(() => editor.off("transaction", follow));
}
const base = (view: string) => (editor: Editor, at: Range) =>
  later(editor, at, async () => {
    const { createDatabase, getDbMap, DB_ORIGIN } = await loadDatabase();
    const doc = docOf(editor);
    const id = createDatabase(doc, "blank");
    if (view !== "table") doc.transact(() => getDbMap(doc, id)?.set("view", view), DB_ORIGIN);
    return { type: "database", attrs: { dbId: id } };
  });
const files = (accept: string, kind?: "image" | "file") => (editor: Editor, at: Range) => {
  editor.view.dispatch(editor.state.tr.delete(at.from, at.to));
  pickFile(accept, (file) => addFiles(editor, [file], undefined, kind));
};
const csv = (editor: Editor, at: Range) => {
  editor.view.dispatch(editor.state.tr.delete(at.from, at.to));
  pickFile(".csv,.tsv,text/csv", (file) => {
    const from = editor.state.selection.from;
    later(editor, { from, to: from }, async () => {
      const { importCsvToDatabase } = await loadDatabase();
      const name = file.name.replace(/\.[^.]+$/, "");
      const users = peopleRef.current?.pickable();
      const id = importCsvToDatabase(docOf(editor), await file.text(), name, { users });
      return { type: "database", attrs: { dbId: id } };
    });
  });
};
const sides = (count: number) =>
  put(
    () => ({
      type: "columns",
      content: Array.from({ length: count }, () => ({ type: "column", content: [row({ type: "line" })] })),
    }),
    true,
  );
const newKinds: [NewKind, string, string][] = [
  ["docs", "Doc", "word document"],
  ["sheets", "Sheet", "excel spreadsheet"],
  ["slides", "Slides", "powerpoint deck presentation"],
  ["whiteboard", "Whiteboard", "draw board diagram"],
];

/** Asks for the address of a link preview or an embed, where the caret is. */
export type AskUrl = (kind: "bookmark" | "embed", editor: Editor, at: Range) => void;

export function blockOffers(host: PageHost, askUrl: AskUrl): Offer[] {
  const { create } = host;
  return [
    ...turns.map(({ turn, ...choice }) => ({
      ...choice,
      group: "Basic blocks",
      run:
        turn.type === "codeBlock"
          ? put(() => ({ type: "codeBlock" }), true)
          : (editor: Editor, at: Range) => placeLine(editor, at, turn.attrs),
    })),
    { group: "Basic blocks", name: "Table", icon: Table2, words: "grid simple cells", run: put(() => tableJSON(3, 3), true) },
    { group: "Basic blocks", name: "Divider", icon: Minus, keys: "---", words: "line rule", run: put(() => ({ type: "divider" })) },
    ...(create
      ? newKinds.map(([kind, name, words]) => ({
          group: "Pages",
          name,
          words,
          icon: <LibraryTypeIcon kind={kind} />,
          run: (editor: Editor, at: Range) => {
            let made = "";
            later(
              editor,
              at,
              async () => {
                made = (await create(kind)) ?? "";
                return made ? { type: "file", attrs: { fileId: made } } : null;
              },
              () => host.open(made),
            );
          },
        }))
      : []),
    { group: "Database", name: "Table database", icon: Sheet, words: "table grid", run: base("table") },
    { group: "Database", name: "Board", icon: Kanban, words: "database kanban", run: base("board") },
    { group: "Database", name: "Calendar", icon: CalendarDays, words: "database dates", run: base("calendar") },
    { group: "Database", name: "Gallery", icon: LayoutGrid, words: "database cards", run: base("gallery") },
    { group: "Database", name: "Import a CSV", icon: Upload, words: "database spreadsheet", run: csv },
    { group: "Media and layout", name: "Image", icon: ImagePlus, words: "picture photo", run: files("image/*", "image") },
    { group: "Media and layout", name: "Video or audio", icon: SquarePlay, words: "movie sound music", run: files("video/*,audio/*", "file") },
    { group: "Media and layout", name: "File", icon: Paperclip, words: "attachment upload pdf", run: files("", "file") },
    { group: "Media and layout", name: "Link preview", icon: PanelTop, words: "bookmark web url", run: (editor, at) => askUrl("bookmark", editor, at) },
    { group: "Media and layout", name: "Embed", icon: SquarePlay, words: "youtube vimeo loom figma maps", run: (editor, at) => askUrl("embed", editor, at) },
    { group: "Media and layout", name: "2 columns", icon: Columns2, words: "layout side", run: sides(2) },
    { group: "Media and layout", name: "3 columns", icon: Columns3, words: "layout side", run: sides(3) },
    ...(host.math
      ? [{ group: "Media and layout", name: "Formula", icon: Sigma, words: "math equation tex latex", run: put(() => ({ type: "math", attrs: { tex: "" } })) }]
      : []),
  ];
}

const inline = (node: JSONContent) => (editor: Editor, at: Range) =>
  void editor
    .chain()
    .focus()
    .insertContentAt(at, [node, { type: "text", text: " " }])
    .run();

function mentionOffers(host: PageHost): Offer[] {
  const people = peopleRef.current;
  const day = (ahead: number) => isoDate(addDays(new Date(), ahead));
  const date = (name: string, ahead: number): Offer => ({
    group: "Dates",
    name,
    icon: CalendarDays,
    keys: new Date(`${day(ahead)}T12:00`).toLocaleDateString(undefined, { month: "long", day: "numeric" }),
    run: inline({ type: "dateMention", attrs: { date: day(ahead) } }),
  });
  return [
    ...(people?.pickable() ?? []).map((person) => ({
      group: "People",
      name: person.name,
      keys: person.detail,
      icon: (
        <Avatar size="xs" aria-hidden>
          <AvatarImage src={person.avatar} alt="" />
          <AvatarFallback>{people?.initialsOf(person.id, person.name)}</AvatarFallback>
        </Avatar>
      ),
      run: inline({ type: "mention", attrs: { id: person.id, label: person.name } }),
    })),
    ...host.items.list().map((item) => ({
      group: "Pages",
      name: item.title,
      icon: item.icon as MenuIcon,
      keys: item.detail,
      // No name is written into the page: it may be one that others must not see.
      run: inline({ type: "canvasLink", attrs: { fileId: item.id, label: "" } }),
    })),
    date("Today", 0),
    date("Tomorrow", 1),
    {
      group: "Dates",
      name: "Pick a date…",
      words: "date calendar",
      icon: CalendarDays,
      run: (editor, at) => {
        inline({ type: "dateMention", attrs: { date: day(0) } })(editor, at);
        datePickStore.set(at.from);
      },
    },
  ];
}

export function linkOffers({ url }: PastedLink): Offer[] {
  const embed = resolveEmbed(url);
  const swap = (lead: () => JSONContent) => (editor: Editor, at: Range) => {
    placeRows(editor, at, [row(lead())]);
  };
  return [
    { group: "Paste as", name: "Link", icon: Link2, run: () => {} },
    {
      group: "Paste as",
      name: "Link preview",
      icon: PanelTop,
      run: swap(() => {
        markPending(url);
        return bookmarkNode(url);
      }),
    },
    ...(embed
      ? [
          {
            group: "Paste as",
            name: `Embed from ${embed.label}`,
            icon: SquarePlay,
            run: swap(() => ({
              type: "embed",
              attrs: { provider: embed.provider, url, title: hostOf(url) },
            })),
          },
        ]
      : []),
  ];
}

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
function match(all: Offer[], query: string): Offer[] {
  const asked = fold(query.trim());
  if (!asked) return all;
  const starts = (offer: Offer) => Number(fold(offer.name).startsWith(asked));
  return all
    .filter(
      (offer) =>
        fold(offer.name).includes(asked) ||
        offer.words?.split(" ").some((word) => word.startsWith(asked)),
    )
    .sort((a, b) => starts(b) - starts(a));
}

/* ---------- The list ---------- */

export interface Asked {
  label: string;
  items: Offer[];
  rect: DOMRect;
  pick(offer: Offer): void;
  close?(): void;
}
export type AskKeys = MutableRefObject<(event: KeyboardEvent) => boolean>;

const asker = (
  char: string,
  label: string,
  all: () => Offer[],
  show: (asked: Asked | null) => void,
  keys: AskKeys,
) =>
  Extension.create({
    name: `ask${char}`,
    // Enter picks from the list before it makes a new line.
    priority: 1100,
    addProseMirrorPlugins() {
      const tell = (props: SuggestionProps<Offer, Offer>) => {
        const rect = props.clientRect?.();
        const open = rect && props.items.length;
        show(open ? { label, items: props.items, rect, pick: props.command } : null);
      };
      return [
        Suggestion<Offer, Offer>({
          editor: this.editor,
          char,
          pluginKey: new PluginKey(`ask${char}`),
          allowSpaces: char === "@",
          allow: ({ state, range }) => !state.doc.resolve(range.from).parent.type.spec.code,
          items: ({ query }) => match(all(), query).slice(0, query || char === "/" ? 40 : 24),
          command: ({ editor, range, props }) => props.run(editor, range),
          render: () => ({
            onStart: tell,
            onUpdate: tell,
            onExit: () => show(null),
            onKeyDown: ({ event }) => keys.current(event),
          }),
        }),
      ];
    },
  });

export const askers = (
  host: () => PageHost,
  askUrl: AskUrl,
  show: (asked: Asked | null) => void,
  keys: AskKeys,
) => [
  asker("/", "Blocks", () => blockOffers(host(), askUrl), show, keys).extend({
    // Slash commands put blocks into the page, which a table's cell can't hold.
    name: "askBlocks",
  }),
  asker("@", "People, pages and dates", () => mentionOffers(host()), show, keys).extend({
    name: "askMentions",
  }),
  Extension.create({
    name: "askPasted",
    priority: 1100,
    addProseMirrorPlugins: () => [
      new Plugin({
        key: new PluginKey("askPasted"),
        props: {
          handleKeyDown: (_view, event) => !!pastedLink.get() && keys.current(event),
        },
        view: () => ({
          update: (view, before) => {
            const pasted = pastedLink.get();
            if (!pasted) return;
            // Going on with anything else leaves the link as it is.
            const { selection, doc } = view.state;
            if (selection.from !== pasted.to || before.doc.content.size > doc.content.size) {
              pastedLink.set(null);
            }
          },
        }),
      }),
    ],
  }),
];

export function AskList({ asked, keys }: { asked: Asked | null; keys: AskKeys }) {
  const [at, setAt] = useState(0);
  const [hidden, setHidden] = useState(false);
  const count = asked?.items.length;
  useEffect(() => setAt(0), [count]);
  useEffect(() => setHidden(false), [!asked]);
  const shown = asked && !hidden ? asked : null;
  keys.current = (event) => {
    if (!shown) return false;
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (step) {
      setAt((at + step + shown.items.length) % shown.items.length);
      return true;
    }
    if (event.key === "Enter" || event.key === "Tab") {
      shown.pick(shown.items[at] ?? shown.items[0]);
      return true;
    }
    if (event.key !== "Escape") return false;
    if (shown.close) shown.close();
    else setHidden(true);
    return true;
  };
  if (!shown) return null;
  const { rect, items } = shown;
  // The room on each side of the caret, less the gap to it (6px) and to the window's edge (8px).
  const below = innerHeight - rect.bottom - 14;
  const over = rect.top - 14;
  const above = below < 340 && over > below;
  return createPortal(
    <SuggestionList
      followSelection
      aria-label={shown.label}
      className="misty-scrollbar fixed z-(--stack-pane-top) w-72 max-w-[calc(100vw-16px)] overflow-y-auto"
      style={{
        left: `clamp(8px, ${rect.left}px, calc(100vw - var(--spacing) * 72 - 8px))`,
        maxHeight: `min(calc(var(--spacing) * 80), ${above ? over : below}px)`,
        ...(above ? { bottom: innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }),
      }}
    >
      {items.flatMap((offer, index) => [
        offer.group !== items[index - 1]?.group ? (
          <Text key={offer.group} as="div" size="meta" weight="medium" tone="muted" className="px-2 pt-1.5 pb-0.5">
            {offer.group}
          </Text>
        ) : null,
        <SuggestionItem
          key={`${offer.group}:${offer.name}:${index}`}
          icon={offer.icon}
          label={offer.name}
          detail={offer.keys}
          selected={index === at}
          onPointerMove={() => {
            if (index !== at) setAt(index);
          }}
          onClick={() => shown.pick(offer)}
        />,
      ])}
    </SuggestionList>,
    document.body,
  );
}

/** Whether the caret's row can be turned into something. */
export const sameTurn = (attrs: LineAttrs | null, code: boolean, { turn }: Choice) =>
  turn.type === "codeBlock"
    ? code
    : !!attrs && attrs.kind === turn.attrs.kind && (attrs.kind !== "heading" || attrs.level === turn.attrs.level);
export function nowTurn(editor: Editor): Choice {
  const lead = rowAt(editor.state.selection.$from)?.node.child(0);
  const code = lead?.type.name === "codeBlock";
  const attrs = lead?.type.name === "line" ? (lead.attrs as LineAttrs) : null;
  return turns.find((choice) => sameTurn(attrs, code, choice)) ?? turns[0];
}
