// The bar over a phone's keyboard: what the handle beside a block does where nothing can hover.
import type { Editor } from "@tiptap/core";
import {
  ArrowDown,
  ArrowUp,
  AtSign,
  Ellipsis,
  IndentDecrease,
  IndentIncrease,
  Plus,
} from "lucide-react";
import { useEffect, useReducer, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  FormatBar,
  FormatBarGap,
  FormatButton,
  IconButton,
} from "../src/index";
import { BlockMenu, addBlock } from "./block_menu";
import { chosen, slideRows, type Range } from "./rows";

export function TouchBar({ editor, onComment }: { editor: Editor; onComment(range: Range): void }) {
  const [, again] = useReducer((count: number) => count + 1, 0);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    editor.on("transaction", again).on("focus", again).on("blur", again);
    return () => void editor.off("transaction", again).off("focus", again).off("blur", again);
  }, [editor]);
  const range = chosen(editor.state);
  if (!range || !(editor.isFocused || menu)) return null;
  const press = (keys: string) => () => void editor.commands.keyboardShortcut(keys);
  return (
    <FormatBar label="Blocks" className="n-touch">
      <FormatButton label="Add a block" onPress={() => addBlock(editor, range.from)}>
        <Plus />
      </FormatButton>
      <FormatButton
        label="Mention a person, page or date"
        onPress={() => editor.chain().focus().insertContent("@").run()}
      >
        <AtSign />
      </FormatButton>
      <FormatBarGap />
      <FormatButton label="Move out" onPress={press("Shift-Tab")}>
        <IndentDecrease />
      </FormatButton>
      <FormatButton label="Move in" onPress={press("Tab")}>
        <IndentIncrease />
      </FormatButton>
      <FormatButton label="Move up" onPress={() => slideRows(editor, -1)}>
        <ArrowUp />
      </FormatButton>
      <FormatButton label="Move down" onPress={() => slideRows(editor, 1)}>
        <ArrowDown />
      </FormatButton>
      <span className="flex-1" />
      <DropdownMenu open={menu} onOpenChange={setMenu}>
        <DropdownMenuTrigger asChild>
          <IconButton size="sm" label="More for this block">
            <Ellipsis />
          </IconButton>
        </DropdownMenuTrigger>
        <BlockMenu editor={editor} range={range} onComment={onComment} />
      </DropdownMenu>
    </FormatBar>
  );
}
