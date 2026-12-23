import { cn } from "../../class_names";
import { Pressable } from "../../controls/Pressable";
import { Text } from "../../display/Text";
import { Tooltip } from "../../overlays/Tooltip";

export interface EditorBlameLine {
  line: number;
  sha: string;
  shortSha: string;
  author: string;
  date: string;
  summary: string;
}

export interface EditorBlameMarkerProps {
  /** Author display name. */
  author: string;
  /** Compact formatted date or relative time. */
  date: string;
  /** Short commit SHA shown in tooltip and optional click action. */
  shortSha: string;
  /** Commit subject shown in the tooltip. */
  summary: string;
  /** Opens the commit diff when clicked. */
  onSelect?(): void;
  className?: string;
}

/**
 * Compact Git blame gutter annotation showing author and date with a commit summary tooltip.
 * Clicking opens the corresponding commit diff in Editor.
 */
export function EditorBlameMarker({
  author,
  date,
  shortSha,
  summary,
  onSelect,
  className,
}: EditorBlameMarkerProps) {
  const tip = `${shortSha} ${summary} (${author}, ${date})`;
  const body = (
    <span className="flex min-w-0 items-center gap-2 font-mono text-caption">
      <Text bare size="caption" tone="muted" className="min-w-0 flex-1">
        {author}
      </Text>
      <Text bare size="caption" tone="muted" className="shrink-0">
        {date}
      </Text>
    </span>
  );

  return (
    <Tooltip content={tip}>
      {onSelect ? (
        <Pressable
          data-slot="editor-blame-marker"
          onClick={onSelect}
          className={cn(
            "inline-flex w-[180px] max-w-full items-center rounded-sm px-1.5 py-px text-left",
            className,
          )}
        >
          {body}
        </Pressable>
      ) : (
        <span
          data-slot="editor-blame-marker"
          className={cn("inline-flex w-[180px] max-w-full items-center px-1.5 py-px", className)}
        >
          {body}
        </span>
      )}
    </Tooltip>
  );
}
