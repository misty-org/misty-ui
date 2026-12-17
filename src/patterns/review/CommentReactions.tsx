// Adapted from Orca 298e0587 components/github/CommentReactions.tsx and
// pr-comment-reactions.ts. MIT © 2026 Lovecast Inc. See NOTICE.
import { useRef, useState } from "react";
import { SmilePlus } from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../../overlays/Popover";

const reactions = [
  ["+1", "👍", "thumbs up"],
  ["-1", "👎", "thumbs down"],
  ["laugh", "😄", "laugh"],
  ["confused", "😕", "confused"],
  ["heart", "❤️", "heart"],
  ["hooray", "🎉", "hooray"],
  ["rocket", "🚀", "rocket"],
  ["eyes", "👀", "eyes"],
] as const;
type Kind = (typeof reactions)[number][0];
export type CommentReaction = {
  content: Kind;
  count: number;
  viewerHasReacted: boolean;
};
export type ReviewReactionAction = {
  kind: "reaction";
  commentId: string;
  revision: string;
  content: Kind;
  reacted: boolean;
};
export type CommentReactionSummary = {
  revision: string;
  viewer: string;
  canUpdate?: boolean;
  items: CommentReaction[];
};
export function CommentReactions({
  commentId,
  author,
  subject = "comment",
  summary,
  busy,
  onAction,
}: {
  commentId: string;
  author: string;
  subject?: "comment" | "issue";
  summary: CommentReactionSummary;
  busy?: boolean;
  onAction?(action: ReviewReactionAction): Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<ReviewReactionAction>();
  const writing = useRef(false);
  const label = "React to " + author + "’s GitHub " + subject;
  const row = (key: Kind) => summary.items.find((item) => item.content === key);
  function select(key: Kind) {
    if (!onAction || busy || writing.current) return;
    setChoice({
      kind: "reaction",
      commentId,
      revision: summary.revision,
      content: key,
      reacted: !row(key)?.viewerHasReacted,
    });
    setOpen(true);
  }
  function close() {
    setOpen(false);
    setChoice(undefined);
  }
  async function commit() {
    if (!onAction || !choice || busy || writing.current) return;
    writing.current = true;
    try {
      await onAction(choice);
    } finally {
      writing.current = false;
      close();
    }
  }
  const selected = reactions.find(([key]) => key === choice?.content);
  if (!summary.items.length && !onAction) return null;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1">
      {onAction && (
        <Popover
          open={open}
          onOpenChange={(next) => {
            if (!writing.current) {
              if (next) setOpen(true);
              else close();
            }
          }}
        >
          <PopoverTrigger asChild>
            <IconButton size="sm" disabled={busy} label={label}>
              <SmilePlus />
            </IconButton>
          </PopoverTrigger>
          <PopoverContent size="sm" align="start" side="top" aria-label={label}>
            {choice && selected ? (
              <div className="grid min-w-0 gap-2">
                <Text as="div" wrap size="control">
                  {choice.reacted ? "Add " : "Remove "}
                  {selected[1]} {choice.reacted ? "on" : "from"} {author}’s{" "}
                  {subject} as @{summary.viewer}?
                </Text>
                <div className="flex flex-wrap justify-end gap-1">
                  <Button
                    size="sm"
                    disabled={busy}
                    variant="quiet"
                    onClick={close}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    disabled={busy}
                    variant="primary"
                    onClick={() => void commit()}
                  >
                    {choice.reacted ? "Add on GitHub" : "Remove on GitHub"}
                  </Button>
                </div>
              </div>
            ) : (
              <div
                role="group"
                aria-label="GitHub reactions"
                className="grid grid-cols-4 gap-1"
              >
                {reactions.map(([key, icon, name]) => {
                  const mine = row(key)?.viewerHasReacted;
                  return (
                    <Button
                      key={key}
                      aria-label={
                        (mine ? "Remove " : "Add ") + name + " reaction"
                      }
                      aria-pressed={!!mine}
                      variant={mine ? "secondary" : "quiet"}
                      disabled={busy}
                      onClick={() => select(key)}
                    >
                      {icon}
                    </Button>
                  );
                })}
              </div>
            )}
          </PopoverContent>
        </Popover>
      )}
      {reactions.map(([key, icon, name]) => {
        const entry = row(key);
        if (!entry || entry.count <= 0) return null;
        const content = icon + " " + entry.count;
        return onAction ? (
          <Button
            key={key}
            size="sm"
            variant={entry.viewerHasReacted ? "secondary" : "quiet"}
            disabled={busy}
            aria-pressed={entry.viewerHasReacted}
            aria-label={
              name +
              " reactions on " +
              author +
              "’s " +
              subject +
              ", " +
              entry.count
            }
            onClick={() => select(key)}
          >
            {content}
          </Button>
        ) : (
          <Text key={key} size="meta">
            {content}
          </Text>
        );
      })}
    </div>
  );
}

export interface IssueReactionPage {
  title: string;
  state: string;
  rows: {
    id: string;
    author: string;
    body: string;
    summary: CommentReactionSummary;
    canUpdate?: boolean;
    canDelete?: boolean;
  }[];
}
