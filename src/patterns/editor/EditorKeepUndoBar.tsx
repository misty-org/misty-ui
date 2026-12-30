import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "../../class_names";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import "./editor_review.css";

export interface EditorKeepUndoBarProps {
  /** Number of pending review hunks in the open file. */
  count: number;
  /** Optional 1-based index of the active hunk. */
  current?: number;
  /** File path or short name being reviewed. */
  label?: string;
  /** Shown in place of the number of changes, such as "New file" or "Deleted". */
  summary?: string;
  /** Disable actions while an undo/keep write is running. */
  busy?: boolean;
  /** Jump to the previous changed hunk. */
  onPrevious?(): void;
  /** Jump to the next changed hunk. */
  onNext?(): void;
  /** Undo all pending agent edits in this file. */
  onUndoAll(): void;
  /** Keep all pending agent edits in this file. */
  onKeepAll(): void;
  className?: string;
}

/**
 * Compact review bar shown above an open file when an agent has written edits to disk and the
 * person can Keep or Undo each change in place. Navigation sits at the start; Undo stays on the
 * left and Keep (the positive action) stays on the right.
 */
export function EditorKeepUndoBar({
  count,
  current,
  label,
  summary: givenSummary,
  busy = false,
  onPrevious,
  onNext,
  onUndoAll,
  onKeepAll,
  className,
}: EditorKeepUndoBarProps) {
  const summary =
    givenSummary ??
    (current && count > 0
      ? `${current} of ${count} ${count === 1 ? "change" : "changes"}`
      : `${count} ${count === 1 ? "change" : "changes"}`);
  return (
    <Surface
      tone="card"
      edge="hairline"
      data-slot="editor-keep-undo-bar"
      className={cn(
        "flex shrink-0 items-center justify-between gap-2 border-x-0 border-t-0 px-3 py-1.5",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        {onPrevious && onNext ? (
          <div className="flex items-center gap-(--ui-control-gap)">
            <IconButton label="Previous change" disabled={busy || count === 0} onClick={onPrevious}>
              <ChevronUp />
            </IconButton>
            <IconButton label="Next change" disabled={busy || count === 0} onClick={onNext}>
              <ChevronDown />
            </IconButton>
          </div>
        ) : null}
        <Text size="meta" weight="medium" tone="bright">
          {label ? `Review edits in ${label}` : "Review agent edits"}
        </Text>
        <Text size="meta" tone="muted">
          {summary}
        </Text>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button size="sm" variant="quiet" disabled={busy} onClick={onUndoAll}>
          Undo all
        </Button>
        <Button size="sm" variant="primary" disabled={busy} onClick={onKeepAll}>
          Keep all
        </Button>
      </div>
    </Surface>
  );
}
