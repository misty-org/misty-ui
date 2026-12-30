// The bar over picked words, what a link can do, the tools of a table, and the address field of a
// link preview or an embed.
import type { Editor } from "@tiptap/core";
import { BubbleMenu } from "@tiptap/react/menus";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import { useEffect, useReducer, useRef, useState, type RefObject } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bold,
  Code,
  Copy,
  ExternalLink,
  Highlighter,
  Italic,
  Link2,
  MessageSquarePlus,
  Pencil,
  Send,
  Strikethrough,
  Table2,
  TableCellsMerge,
  TableCellsSplit,
  Trash2,
  Underline,
  Unlink,
  type LucideIcon,
} from "lucide-react";
import {
  applyLink,
  linkStore,
  normalizeHref,
  openLinkEditor,
  removeLink,
} from "../canvas/editor/editor/linkstate";
import { loadTables } from "../canvas/editor/editor/table";
import { tableStore, trackTable } from "../canvas/editor/editor/tablestate";
import { bookmarkNode, hostOf, resolveEmbed } from "../canvas/editor/lib/embeds";
import { useStore } from "../canvas/editor/lib/store";
import { markPending } from "../canvas/editor/lib/unfurl";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  FormatBar,
  FormatBarGap,
  FormatButton,
  Input,
  MenuCheckItem,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Popover,
  PopoverAnchor,
  PopoverContent,
  Text,
  notify,
} from "../src/index";
import { Colors } from "./colors";
import { usePage } from "./host";
import { nowTurn, turns } from "./offers";
import { picks, placeRows, reach, removeRows, rowAt, turnInto, type Range } from "./rows";

const useTransactions = (editor: Editor) => {
  const [, again] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    editor.on("transaction", again);
    return () => void editor.off("transaction", again);
  }, [editor]);
};
const still = (event: Event) => event.preventDefault();

const marks: [string, string, LucideIcon, string][] = [
  ["bold", "Bold", Bold, "⌘B"],
  ["italic", "Italic", Italic, "⌘I"],
  ["underline", "Underline", Underline, "⌘U"],
  ["strike", "Strikethrough", Strikethrough, "⌘⇧S"],
  ["code", "Code", Code, "⌘E"],
];

// Constants, because the menu answers new options with a transaction, and the bar draws again on
// every transaction.
const overText = { placement: "top-start", offset: 8 } as const;
const showsBar = ({ editor, state }: { editor: Editor; state: EditorState }) => {
  const { selection } = state;
  const parent = selection.$from.parent.type.name;
  return (
    editor.isEditable &&
    !selection.empty &&
    !picks.getState(state) &&
    !reach(state) &&
    (parent === "line" || parent === "paragraph")
  );
};

export function PickBar({
  editor,
  onComment,
  onSendToAgent,
}: {
  editor: Editor;
  onComment(range: Range): void;
  onSendToAgent?(selectedText: string): void;
}) {
  useTransactions(editor);
  const row = rowAt(editor.state.selection.$from);
  const inCell = editor.state.selection.$from.parent.type.name === "paragraph";
  return (
    <BubbleMenu
      editor={editor}
      updateDelay={120}
      options={overText}
      shouldShow={showsBar}
    >
      <FormatBar label="Format text">
        {row && !inCell ? (
          <>
            <DropdownMenu modal={false}>
              <MenuTrigger label="Turn into" value={nowTurn(editor).name} />
              <DropdownMenuContent align="start" onCloseAutoFocus={still}>
                {turns.map((choice) => (
                  <MenuItem
                    key={choice.name}
                    icon={choice.icon}
                    label={choice.name}
                    onSelect={() =>
                      turnInto(
                        editor,
                        { from: row.pos, to: row.pos + row.node.nodeSize },
                        choice.turn,
                      )
                    }
                  />
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <FormatBarGap />
          </>
        ) : null}
        {marks.map(([name, label, Icon, keys]) => (
          <FormatButton
            key={name}
            label={label}
            shortcut={keys}
            pressed={editor.isActive(name)}
            onPress={() => editor.chain().focus().toggleMark(name).run()}
          >
            <Icon />
          </FormatButton>
        ))}
        <FormatButton
          label="Link"
          shortcut="⌘K"
          pressed={editor.isActive("link")}
          onPress={() => openLinkEditor(editor)}
        >
          <Link2 />
        </FormatButton>
        <FormatBarGap />
        <DropdownMenu modal={false}>
          <MenuTrigger iconOnly icon={Highlighter} label="Color" />
          <DropdownMenuContent align="start" onCloseAutoFocus={still}>
            <Colors
              value={String(editor.getAttributes("tint").color ?? "")}
              onPick={(color) => {
                const chain = editor.chain().focus();
                (color ? chain.setMark("tint", { color }) : chain.unsetMark("tint")).run();
              }}
            />
          </DropdownMenuContent>
        </DropdownMenu>
        <FormatButton
          label="Comment"
          shortcut="⌘⇧M"
          onPress={() => {
            const { from, to } = editor.state.selection;
            onComment({ from, to });
          }}
        >
          <MessageSquarePlus />
        </FormatButton>
        {onSendToAgent ? (
          <FormatButton
            label="Send to agent"
            onPress={() => {
              const { from, to } = editor.state.selection;
              const selected = editor.state.doc.textBetween(from, to, "\n\n").trim();
              if (selected) onSendToAgent(selected);
            }}
          >
            <Send />
          </FormatButton>
        ) : null}
      </FormatBar>
    </BubbleMenu>
  );
}

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
/** A popover hung from a place in the text. */
const from = (rect: Rect): RefObject<{ getBoundingClientRect(): DOMRect }> => ({
  current: {
    getBoundingClientRect: () =>
      new DOMRect(rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top),
  },
});

export function LinkPop({ editor }: { editor: Editor }) {
  const { host, editable } = usePage();
  const edit = useStore(linkStore);
  const [draft, setDraft] = useState("");
  const at = edit ? `${edit.mode}:${edit.from}:${edit.to}` : "";
  useEffect(() => setDraft(edit?.href ?? ""), [at]);
  useEffect(() => () => linkStore.set(null), []);
  if (!edit || !editable) return null;
  const close = () => linkStore.set(null);
  // What was typed is kept when the field closes; Escape leaves the link as it was.
  const apply = () => {
    if (edit.mode === "edit" && draft.trim() && draft.trim() !== edit.href) {
      if (!applyLink(editor, edit, draft)) {
        notify({ message: "That isn’t a web address.", tone: "error" });
      }
    }
    close();
  };
  if (edit.mode === "view") {
    const { left, top, right, bottom } = edit.rect;
    return (
      <DropdownMenu open modal={false} onOpenChange={(open) => !open && close()}>
        <DropdownMenuTrigger asChild>
          <span
            aria-hidden
            tabIndex={-1}
            className="pointer-events-none fixed"
            style={{ left, top, width: right - left, height: bottom - top }}
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (!linkStore.get()) editor.view.focus();
          }}
        >
          <MenuItem
            icon={ExternalLink}
            label={`Open ${hostOf(edit.href)}`}
            onSelect={() => host.linkClick(edit.href)}
          />
          <MenuItem
            icon={Pencil}
            label="Edit link"
            onSelect={() => setTimeout(() => linkStore.set({ ...edit, mode: "edit" }))}
          />
          <MenuItem
            icon={Copy}
            label="Copy link"
            onSelect={() => void navigator.clipboard?.writeText(edit.href)}
          />
          <MenuItem icon={Unlink} label="Remove link" onSelect={() => removeLink(editor, edit)} />
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }
  return (
    <Popover open onOpenChange={(open) => !open && apply()}>
      <PopoverAnchor virtualRef={from(edit.rect)} />
      <PopoverContent
        side="bottom"
        align="start"
        aria-label="Link"
        onCloseAutoFocus={still}
        onEscapeKeyDown={(event) => {
          event.preventDefault();
          close();
          editor.commands.focus();
        }}
      >
        <Input
          autoFocus
          aria-label="Web address"
          placeholder="Paste or type a link"
          value={draft}
          aria-invalid={!!draft.trim() && !normalizeHref(draft)}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            apply();
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

export interface UrlAsked {
  kind: "bookmark" | "embed";
  at: Range;
  rect: Rect;
}

/** Asks for the address a link preview or an embed shows. */
export function UrlPop({
  editor,
  asked,
  onClose,
}: {
  editor: Editor;
  asked: UrlAsked;
  onClose(): void;
}) {
  const [draft, setDraft] = useState("");
  const [wrong, setWrong] = useState(false);
  const bookmark = asked.kind === "bookmark";
  const close = () => {
    onClose();
    editor.commands.focus();
  };
  const add = () => {
    const url = normalizeHref(draft);
    const embed = url && !bookmark ? resolveEmbed(url) : null;
    if (!url || !/^https?:/.test(url) || (!bookmark && !embed)) return setWrong(true);
    if (bookmark) markPending(url);
    const lead = embed
      ? { type: "embed", attrs: { provider: embed.provider, url, title: hostOf(url) } }
      : bookmarkNode(url);
    onClose();
    placeRows(editor, asked.at, [{ type: "row", content: [lead] }]);
  };
  return (
    <Popover open onOpenChange={(open) => !open && close()}>
      <PopoverAnchor virtualRef={from(asked.rect)} />
      <PopoverContent
        side="bottom"
        align="start"
        aria-label={bookmark ? "Link preview" : "Embed"}
        onCloseAutoFocus={still}
      >
        <Input
          autoFocus
          aria-label="Web address"
          placeholder={bookmark ? "Paste a link" : "Paste a YouTube, Vimeo, Loom, Figma or Maps link"}
          value={draft}
          aria-invalid={wrong}
          onChange={(event) => {
            setDraft(event.target.value);
            setWrong(false);
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            add();
          }}
        />
        {wrong ? (
          <Text as="p" size="meta" tone="danger" className="mt-1.5" wrap>
            {bookmark
              ? "That isn’t a web address."
              : "Only YouTube, Vimeo, Loom, Figma and Google Maps links can be embedded."}
          </Text>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

type Command = (state: EditorState, dispatch?: (tr: Transaction) => void) => boolean;
type Tables = Awaited<ReturnType<typeof loadTables>>;

/** The tools of the table the caret is in, just above it. */
export function TableTools({
  editor,
  frame,
}: {
  editor: Editor;
  frame: RefObject<HTMLDivElement | null>;
}) {
  const at = useStore(tableStore);
  const [tables, setTables] = useState<Tables | null>(null);
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);
  const last = useRef("");
  useEffect(() => trackTable(editor), [editor]);
  useEffect(() => {
    if (at && !tables) void loadTables().then(setTables, () => undefined);
  }, [at, tables]);
  useEffect(() => {
    const move = () => {
      const box = frame.current;
      const dom = at && editor.view.nodeDOM(at.pos);
      if (!box || !(dom instanceof HTMLElement)) return setPlace(null);
      const rect = dom.getBoundingClientRect();
      const outer = box.getBoundingClientRect();
      const next = { left: rect.left - outer.left, top: rect.top - outer.top + box.scrollTop - 34 };
      const key = `${next.left}:${next.top}`;
      if (key !== last.current) setPlace(next);
      last.current = key;
    };
    last.current = "";
    move();
    editor.on("update", move);
    window.addEventListener("resize", move);
    return () => {
      editor.off("update", move);
      window.removeEventListener("resize", move);
    };
  }, [at, editor, frame]);
  if (!at || !tables || !place) return null;
  const run = (command: Command) => () => {
    editor.commands.focus();
    command(editor.state, editor.view.dispatch);
  };
  const can = (command: Command) => command(editor.state);
  const node = editor.state.doc.nodeAt(at.pos);
  const header =
    node?.type.name === "table" && tables.rowIsHeader(tables.TableMap.get(node), node, 0);
  const item = (icon: LucideIcon, label: string, command: Command, danger = false) => (
    <MenuItem
      icon={icon}
      label={label}
      danger={danger}
      disabled={!can(command)}
      onSelect={run(command)}
    />
  );
  return (
    <div className="n-table-tools" style={place} contentEditable={false}>
      <DropdownMenu modal={false}>
        <MenuTrigger icon={Table2} label="Table" />
        <DropdownMenuContent align="start" onCloseAutoFocus={still}>
          {item(ArrowUp, "Add row above", tables.addRowBefore)}
          {item(ArrowDown, "Add row below", tables.addRowAfter)}
          {item(ArrowLeft, "Add column left", tables.addColumnBefore)}
          {item(ArrowRight, "Add column right", tables.addColumnAfter)}
          <MenuSeparator />
          <MenuCheckItem
            label="Header row"
            checked={header}
            onCheckedChange={run(tables.toggleHeaderRow)}
          />
          {item(TableCellsMerge, "Merge cells", tables.mergeCells)}
          {item(TableCellsSplit, "Split cell", tables.splitCell)}
          <MenuSeparator />
          {item(Trash2, "Delete row", tables.deleteRow, true)}
          {item(Trash2, "Delete column", tables.deleteColumn, true)}
          <MenuItem
            icon={Trash2}
            label="Delete table"
            danger
            onSelect={() => {
              const row = rowAt(editor.state.doc.resolve(at.pos));
              if (row) removeRows(editor, { from: row.pos, to: row.pos + row.node.nodeSize });
            }}
          />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
