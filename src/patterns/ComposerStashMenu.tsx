// Adapted from T3 Code apps/web/src/components/chat/ComposerStashMenu.tsx at 3230a8a3.
// MIT © 2026 T3 Tools Inc.
import { Bookmark, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { ListRow } from "../display/ListRow";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTrigger,
} from "../overlays/Popover";

const SNIPPET_MAX_CHARS = 90;
const snippetGraphemes = new Intl.Segmenter(undefined, {
  granularity: "grapheme",
});

interface StashedPrompt {
  id: string;
  createdAt: string;
  prompt: string;
  attachments: readonly { name: string }[];
  reply?: { text: string };
}

function stashEntrySnippet(entry: StashedPrompt): string {
  const trimmed = (entry.prompt.trim() || entry.reply?.text.trim() || "").replace(
    /\s+/g,
    " ",
  );
  if (!trimmed) return entry.attachments.map((item) => item.name).join(", ");
  if (trimmed.length <= SNIPPET_MAX_CHARS) return trimmed;
  const end =
    snippetGraphemes.segment(trimmed).containing(SNIPPET_MAX_CHARS)?.index ??
    SNIPPET_MAX_CHARS;
  return `${trimmed.slice(0, end).trimEnd()}…`;
}

/** A thread-local stash. Restoring appends to the editable draft without submitting it. */
export function ComposerStashMenu({
  entries,
  open,
  onOpenChange,
  onRestore,
  onDelete,
}: {
  entries: readonly StashedPrompt[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [confirm, setConfirm] = useState<string>();
  if (!entries.length) return null;
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setConfirm(undefined);
        onOpenChange(next);
      }}
    >
      <PopoverTrigger asChild>
        <IconButton label="Stashed prompts" count={entries.length}>
          <Bookmark />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent
        size="lg"
        side="top"
        align="end"
        aria-label="Stashed prompts"
        onKeyDown={(event) => {
          if (
            event.nativeEvent.isComposing ||
            event.keyCode === 229 ||
            event.altKey ||
            event.shiftKey
          )
            return;
          const target = event.target as HTMLElement;
          const buttons = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              "[data-slot=list-row-open]",
            ),
          );
          const currentIndex = buttons.findIndex((row) => row.contains(target));
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            if (event.metaKey || event.ctrlKey) return;
            event.preventDefault();
            event.stopPropagation();
            const offset = event.key === "ArrowDown" ? 1 : -1;
            const normalizedIndex =
              currentIndex >= 0 ? currentIndex : offset === 1 ? -1 : 0;
            buttons[
              (normalizedIndex + offset + entries.length) % entries.length
            ]?.focus();
          } else if (
            event.key === "Backspace" &&
            (event.metaKey || event.ctrlKey) &&
            currentIndex >= 0
          ) {
            event.preventDefault();
            event.stopPropagation();
            if (!event.repeat) setConfirm(entries[currentIndex]?.id);
          } else if (
            event.key === "Enter" &&
            (event.repeat || event.ctrlKey || event.metaKey)
          ) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        onOpenAutoFocus={(event) => {
          const first = (
            event.target as HTMLElement
          ).querySelector<HTMLElement>("[data-slot=list-row-open]");
          if (first) {
            event.preventDefault();
            first.focus();
          }
        }}
      >
        <PopoverHeader title="Stashed prompts" detail="This session" />
        <div className="mt-2 max-h-72 overflow-y-auto">
          {entries.map((entry) => {
            const snippet = stashEntrySnippet(entry);
            return (
              <ListRow
                key={entry.id}
                label={snippet}
                aria-label={`Restore ${snippet}`}
                description={[
                  entry.reply ? "Reply" : "",
                  entry.prompt || entry.reply
                    ? entry.attachments.map((file) => file.name).join(", ")
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
                state={{ kind: "time", at: entry.createdAt }}
                onOpen={() => {
                  setConfirm(undefined);
                  onRestore(entry.id);
                }}
                trailing={
                  confirm === entry.id ? (
                    <>
                      <Button
                        size="sm"
                        variant="quiet"
                        onClick={() => setConfirm(undefined)}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          setConfirm(undefined);
                          onDelete(entry.id);
                        }}
                      >
                        Delete
                      </Button>
                    </>
                  ) : (
                    <IconButton
                      size="sm"
                      label={`Delete ${snippet}`}
                      onClick={() => setConfirm(entry.id)}
                    >
                      <Trash2 />
                    </IconButton>
                  )
                }
              />
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
