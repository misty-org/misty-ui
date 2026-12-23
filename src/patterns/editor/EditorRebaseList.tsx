import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { cn } from "../../class_names";
import { IconButton } from "../../controls/IconButton";
import { Textarea } from "../../controls/Textarea";
import { OptionSelect } from "../../controls/OptionSelect";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import { reorderIds, usePointerReorder } from "../../hooks/use_pointer_reorder";

export type EditorRebaseAction = "pick" | "reword" | "edit" | "squash" | "fixup" | "drop";

export interface EditorRebaseEntry {
  sha: string;
  shortSha: string;
  subject: string;
  author?: string;
  action: EditorRebaseAction;
  /** The commit's whole message. A reword starts from it. */
  message?: string;
  /** Optional replacement commit message when `action === "reword"`. */
  newMessage?: string;
}

export interface EditorRebaseListProps {
  entries: readonly EditorRebaseEntry[];
  onChange(next: EditorRebaseEntry[]): void;
  disabled?: boolean;
  className?: string;
}

const ACTION_OPTIONS: ReadonlyArray<{ value: EditorRebaseAction; label: string }> = [
  { value: "pick", label: "Pick" },
  { value: "reword", label: "Reword" },
  { value: "edit", label: "Edit" },
  { value: "squash", label: "Squash" },
  { value: "fixup", label: "Fixup" },
  { value: "drop", label: "Drop" },
];

/**
 * Interactive rebase commit list supporting pointer drag reordering, keyboard reordering
 * (`Alt+Shift+Up/Down`), and per-commit action selection (`pick`, `reword`, `edit`, `squash`,
 * `fixup`, `drop`).
 */
export function EditorRebaseList({
  entries,
  onChange,
  disabled = false,
  className,
}: EditorRebaseListProps) {
  const moveEntry = (sha: string, direction: -1 | 1) => {
    const idx = entries.findIndex((item) => item.sha === sha);
    if (idx < 0) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= entries.length) return;
    const next = [...entries];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    onChange(next);
  };

  const reorder = usePointerReorder<HTMLDivElement>({
    scope: "editor-rebase-list",
    axis: "y",
    getDrag: (id) => {
      if (disabled) return null;
      const item = entries.find((e) => e.sha === id);
      if (!item) return null;
      return { id, label: `${item.shortSha} ${item.subject}` };
    },
    onDrop: (drag, targetId, after) => {
      if (disabled) return;
      const ids = entries.map((e) => e.sha);
      const nextIds = reorderIds(ids, [drag.id], targetId, after);
      const bySha = new Map(entries.map((e) => [e.sha, e]));
      const next = nextIds
        .map((sha) => bySha.get(sha))
        .filter((item): item is EditorRebaseEntry => Boolean(item));
      if (next.length === entries.length) onChange(next);
    },
    onKeyboardMove: (id, direction) => {
      if (!disabled) moveEntry(id, direction);
    },
  });

  const updateEntry = (sha: string, patch: Partial<EditorRebaseEntry>) => {
    onChange(entries.map((item) => (item.sha === sha ? { ...item, ...patch } : item)));
  };

  return (
    <div
      {...reorder}
      data-slot="editor-rebase-list"
      data-reorder-list=""
      className={cn("flex flex-col gap-1.5", className)}
    >
      {entries.map((entry, index) => {
        const dropped = entry.action === "drop";
        const folded = entry.action === "squash" || entry.action === "fixup";
        return (
          <Surface
            key={entry.sha}
            tone="card"
            edge="hairline"
            radius="md"
            data-reorder-item={entry.sha}
            className={cn(
              "flex flex-col gap-1.5 px-2.5 py-2",
              dropped && "opacity-60",
              folded && "ml-4",
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                data-reorder-handle=""
                aria-hidden="true"
                className="flex shrink-0 cursor-grab items-center text-[var(--muted-foreground)]"
              >
                <GripVertical className="size-(--ui-icon-detail)" />
              </span>
              <div className="w-[104px] shrink-0" data-reorder-ignore="">
                <OptionSelect
                  aria-label={`Action for ${entry.shortSha}`}
                  value={entry.action}
                  options={ACTION_OPTIONS}
                  disabled={disabled}
                  onValueChange={(value) =>
                    updateEntry(entry.sha, {
                      action: value as EditorRebaseAction,
                      newMessage:
                        value === "reword"
                          ? (entry.newMessage ?? entry.message ?? entry.subject)
                          : entry.newMessage,
                    })
                  }
                />
              </div>
              <Text size="caption" tone="muted" className="shrink-0 font-mono">
                {entry.shortSha}
              </Text>
              <Text
                size="control"
                tone={dropped ? "muted" : "default"}
                className={cn("min-w-0 flex-1", dropped && "line-through")}
              >
                {entry.subject}
              </Text>
              <div className="flex shrink-0 items-center gap-0.5" data-reorder-ignore="">
                <IconButton
                  label={`Move ${entry.shortSha} up`}
                  disabled={disabled || index === 0}
                  onClick={() => moveEntry(entry.sha, -1)}
                >
                  <ArrowUp />
                </IconButton>
                <IconButton
                  label={`Move ${entry.shortSha} down`}
                  disabled={disabled || index === entries.length - 1}
                  onClick={() => moveEntry(entry.sha, 1)}
                >
                  <ArrowDown />
                </IconButton>
              </div>
            </div>
            {entry.action === "reword" ? (
              <div className="pl-6" data-reorder-ignore="">
                <Textarea
                  rows={3}
                  aria-label={`New message for ${entry.shortSha}`}
                  value={entry.newMessage ?? entry.message ?? entry.subject}
                  disabled={disabled}
                  onChange={(event) => updateEntry(entry.sha, { newMessage: event.target.value })}
                  placeholder="New commit message"
                />
              </div>
            ) : null}
          </Surface>
        );
      })}
    </div>
  );
}
