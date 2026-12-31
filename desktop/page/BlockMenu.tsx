// What can be done with a block, from its handle or from the bar over a phone's keyboard.
import type { Editor } from "@tiptap/core";
import { Copy, Link2, MessageSquarePlus, Paintbrush, Repeat2, Trash2 } from "lucide-react";
import { DropdownMenuContent, MenuItem, MenuSeparator, MenuSubmenu } from "../src/index";
import { Colors } from "./colors";
import { usePage } from "./host";
import { sameTurn, turns } from "./offers";
import { duplicateRows, isBlankRow, paintRows, removeRows, rowId, turnInto, type Range } from "./rows";
import type { LineAttrs } from "./schema";

/** Asks what goes below a block, or in it while it is empty. */
export function addBlock(editor: Editor, pos: number) {
  const row = editor.state.doc.nodeAt(pos);
  if (!row) return;
  const at = isBlankRow(row) ? pos : pos + row.nodeSize;
  const chain = editor.chain();
  if (at !== pos) chain.insertContentAt(at, { type: "row", content: [{ type: "line" }] });
  chain
    .setTextSelection(at + 2)
    .focus()
    .insertContent("/")
    .run();
}

export function BlockMenu({
  editor,
  range,
  onComment,
}: {
  editor: Editor;
  range: Range;
  onComment(range: Range): void;
}) {
  const { host } = usePage();
  const node = editor.state.doc.nodeAt(range.from);
  const lead = node?.child(0);
  const attrs = lead?.type.name === "line" ? (lead.attrs as LineAttrs) : null;
  const code = lead?.type.name === "codeBlock";
  if (!node) return null;
  return (
    <DropdownMenuContent
      align="start"
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        editor.view.focus();
      }}
    >
      {attrs || code ? (
        <MenuSubmenu icon={Repeat2} label="Turn into">
          {turns.map((choice) => (
            <MenuItem
              key={choice.name}
              icon={choice.icon}
              label={choice.name}
              shortcut={sameTurn(attrs, code, choice) ? "Now" : undefined}
              onSelect={() => turnInto(editor, range, choice.turn)}
            />
          ))}
        </MenuSubmenu>
      ) : null}
      <MenuSubmenu icon={Paintbrush} label="Color">
        <Colors
          value={String(node.attrs.color ?? "")}
          onPick={(color) => paintRows(editor, range, color)}
        />
      </MenuSubmenu>
      <MenuItem
        icon={MessageSquarePlus}
        label="Comment"
        onSelect={() => onComment(range)}
      />
      <MenuSeparator />
      {host.copyLink ? (
        <MenuItem
          icon={Link2}
          label="Copy link to block"
          onSelect={() => {
            const id = rowId(editor, range.from);
            if (id) host.copyLink?.(id);
          }}
        />
      ) : null}
      <MenuItem
        icon={Copy}
        label="Duplicate"
        shortcut="⌘D"
        onSelect={() => duplicateRows(editor, range)}
      />
      <MenuItem
        icon={Trash2}
        label="Delete"
        shortcut="Del"
        danger
        onSelect={() => removeRows(editor, range)}
      />
    </DropdownMenuContent>
  );
}
