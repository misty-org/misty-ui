// The handle beside each block: add one below, drag it, or open what can be done with it.
import type { Editor } from "@tiptap/core";
import { useEffect, useRef, useState, type DragEvent, type ReactNode, type RefObject } from "react";
import { GripVertical, Plus } from "lucide-react";
import { useStore } from "../canvas/editor/lib/store";
import { DropdownMenu, DropdownMenuTrigger, EmojiPicker, IconButton, Pressable } from "../src/index";
import { usePage } from "./host";
import { BlockMenu, addBlock } from "./block_menu";
import { calloutPick } from "./keys";
import { moveRows, pickRows, picks, type Range, type Spot } from "./rows";

const shownRows = (el: Element) =>
  [...el.children].filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && child.classList.contains("n-row") && child.offsetHeight > 0,
  );

/** The block at a height on the page, taking the nearest column where blocks sit side by side. */
function rowUnder(root: Element, x: number, y: number): HTMLElement | null {
  const rows = shownRows(root);
  const row = rows.find((one) => y < one.getBoundingClientRect().bottom) ?? rows[rows.length - 1];
  const lead = row?.firstElementChild;
  if (!lead) return null;
  if (lead.classList.contains("n-cols")) {
    const far = (column: Element) => {
      const box = column.getBoundingClientRect();
      return Math.max(box.left - 40 - x, x - box.right, 0);
    };
    const columns = [...lead.children].filter((one) => one.classList.contains("n-col"));
    if (!columns.length) return row;
    return rowUnder(
      columns.reduce((a, b) => (far(b) < far(a) ? b : a)),
      x,
      y,
    );
  }
  const below = y > lead.getBoundingClientRect().bottom && shownRows(row).length;
  return below ? rowUnder(row, x, y) : row;
}
const posOf = (editor: Editor, row: HTMLElement) => editor.view.posAtDOM(row, 0) - 1;

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface HandleSpot {
  row: HTMLElement;
  left: number;
  top: number;
}

export function Handles({
  editor,
  frame,
  onComment,
  children,
}: {
  editor: Editor;
  frame: RefObject<HTMLDivElement | null>;
  onComment(range: Range): void;
  children: ReactNode;
}) {
  const { editable } = usePage();
  const [on, setOn] = useState<HandleSpot | null>(null);
  const [menu, setMenu] = useState(false);
  const [mark, setMark] = useState<Box | null>(null);
  const lifted = useRef<Range | null>(null);
  const spot = useRef<Spot | null>(null);

  // Someone else's change can take the block away or move it.
  useEffect(() => {
    const changed = ({ transaction }: { transaction: { docChanged: boolean } }) => {
      if (transaction.docChanged && !menu && !lifted.current) setOn(null);
    };
    editor.on("transaction", changed);
    return () => void editor.off("transaction", changed);
  }, [editor, menu]);

  const place = (rect: DOMRect) => {
    const box = frame.current!;
    const outer = box.getBoundingClientRect();
    return { left: rect.left - outer.left, top: rect.top - outer.top + box.scrollTop };
  };
  const hover = (x: number, y: number) => {
    if (!editable || menu || lifted.current) return;
    const row = rowUnder(editor.view.dom, x, y);
    if (!row || y < editor.view.dom.getBoundingClientRect().top - 4) return setOn(null);
    const lead = row.firstElementChild;
    if (!lead) return setOn(null);
    const at = place(lead.getBoundingClientRect());
    const style = getComputedStyle(lead);
    const tall = lead.classList.contains("n-line") ? parseFloat(style.lineHeight) || 24 : 32;
    const top = at.top + (parseFloat(style.paddingTop) || 0) + (tall - 24) / 2;
    setOn((prev) =>
      prev && prev.row === row && prev.top === top && prev.left === at.left
        ? prev
        : { row, left: at.left, top },
    );
  };
  const chosen = (row: HTMLElement): Range | null => {
    const pos = posOf(editor, row);
    const node = editor.state.doc.nodeAt(pos);
    if (node?.type.name !== "row") return null;
    const pick = picks.getState(editor.state);
    return pick && pos >= pick.from && pos < pick.to
      ? pick
      : { from: pos, to: pos + node.nodeSize };
  };
  const over = (event: DragEvent) => {
    const range = lifted.current;
    if (!range) return;
    event.preventDefault();
    event.stopPropagation();
    const { clientX: x, clientY: y } = event;
    const row = rowUnder(editor.view.dom, x, y);
    if (!row) return;
    const pos = posOf(editor, row);
    const rect = row.firstElementChild!.getBoundingClientRect();
    const at = place(rect);
    const where =
      pos >= range.from && pos < range.to
        ? null
        : x > rect.right - 36
          ? "right"
          : x < rect.left - 52
            ? "left"
            : y < rect.top + rect.height / 2
              ? "before"
              : x > rect.left + 60 && row.firstElementChild!.classList.contains("n-line")
                ? "inside"
                : "after";
    spot.current = where && { pos, where };
    if (!where) return setMark(null);
    if (where === "right" || where === "left") {
      const left = at.left + (where === "right" ? rect.width + 8 : -12);
      return setMark({ left, top: at.top, width: 3, height: rect.height });
    }
    const inset = where === "inside" ? 26 : 0;
    const below = where === "inside" ? rect.height : row.getBoundingClientRect().height;
    setMark({
      left: at.left + inset,
      top: at.top + (where === "before" ? -2 : below),
      width: rect.width - inset,
      height: 3,
    });
  };
  const end = () => {
    lifted.current = null;
    spot.current = null;
    setMark(null);
    setOn(null);
  };
  const land = (event: DragEvent) => {
    if (!lifted.current) return;
    // Where it lands comes from the drop itself: the last move can be older than that.
    over(event);
    if (spot.current) moveRows(editor, lifted.current, spot.current);
    end();
  };

  return (
    <div
      ref={frame}
      className="n-page misty-scrollbar"
      onMouseMove={(event) => hover(event.clientX, event.clientY)}
      onMouseLeave={() => !menu && setOn(null)}
      onScroll={() => !menu && setOn(null)}
      onKeyDownCapture={() => !menu && setOn(null)}
      onDragOverCapture={over}
      onDropCapture={land}
    >
      {children}
      {on && editable ? (
        <HandleBar
          active={on}
          editor={editor}
          menu={menu}
          setMenu={setMenu}
          onClear={() => setOn(null)}
          chosen={chosen}
          onLift={(pick) => {
            lifted.current = pick;
          }}
          onEnd={end}
          onComment={onComment}
        />
      ) : null}
      {mark ? <div className="n-drop" style={mark} /> : null}
      <CalloutEmoji editor={editor} />
    </div>
  );
}

function HandleBar({
  active,
  editor,
  menu,
  setMenu,
  onClear,
  chosen,
  onLift,
  onEnd,
  onComment,
}: {
  active: HandleSpot;
  editor: Editor;
  menu: boolean;
  setMenu(open: boolean): void;
  onClear(): void;
  chosen(row: HTMLElement): Range | null;
  onLift(range: Range): void;
  onEnd(): void;
  onComment(range: Range): void;
}) {
  const addBelow = () => addBlock(editor, posOf(editor, active.row));
  const range = menu && active.row.isConnected ? chosen(active.row) : null;
  const node = range && editor.state.doc.nodeAt(range.from);
  return (
    <div
      className="n-handles"
      style={{ left: active.left - 50, top: active.top }}
      contentEditable={false}
    >
      <IconButton size="sm" label="Add a block below" onClick={addBelow}>
        <Plus />
      </IconButton>
      <IconButton
        size="sm"
        draggable
        label="Drag to move, click for options"
        className="n-grip"
        aria-expanded={menu}
        onClick={() => {
          const pick = chosen(active.row);
          if (!pick) return onClear();
          pickRows(editor, pick);
          setMenu(true);
        }}
        onDragStart={(event) => {
          const pick = chosen(active.row);
          if (!pick) return event.preventDefault();
          onLift(pick);
          pickRows(editor, pick);
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", "");
          event.dataTransfer.setDragImage(active.row, 0, 12);
        }}
        onDragEnd={onEnd}
      >
        <GripVertical />
      </IconButton>
      <DropdownMenu
        open={menu}
        onOpenChange={(open) => {
          setMenu(open);
          if (!open) onClear();
        }}
      >
        <DropdownMenuTrigger asChild>
          <span className="n-anchor" aria-hidden tabIndex={-1} />
        </DropdownMenuTrigger>
        {range && node ? (
          <BlockMenu editor={editor} range={range} onComment={onComment} />
        ) : null}
      </DropdownMenu>
    </div>
  );
}

/** The emoji of a callout, picked from its own place in the text. */
function CalloutEmoji({ editor }: { editor: Editor }) {
  const { host } = usePage();
  const picked = useStore(calloutPick);
  if (!picked) return null;
  const { rect, pos } = picked;
  return (
    <EmojiPicker
      open
      onOpenChange={(open) => !open && calloutPick.set(null)}
      side="bottom"
      align="start"
      anchor={
        <Pressable
          type="button"
          tabIndex={-1}
          aria-hidden
          className="pointer-events-none fixed"
          style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
        />
      }
      sections={host.emoji.sections}
      search={host.emoji.search}
      onPick={(emoji) => {
        const node = editor.state.doc.nodeAt(pos);
        if (node?.type.name !== "line") return;
        editor.view.dispatch(
          editor.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, emoji }),
        );
      }}
    />
  );
}
