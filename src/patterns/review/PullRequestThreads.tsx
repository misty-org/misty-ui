// Adapted from Orca pull-request-page/conversation/comment-group.tsx and
// comments/reply-form.tsx. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import {
  GithubCommentEditor,
  type GithubCommentEdit,
} from "./GithubCommentEditor";
import { useState, type ReactNode } from "react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Textarea } from "../../controls/Textarea";
import { SectionHeading } from "../../layout/SectionHeading";
import { Surface } from "../../display/Surface";
import { Badge } from "../../display/Badge";
import { Text } from "../../display/Text";
import { CodeBlock } from "../../display/CodeBlock";

import {
  CommentReactions,
  type ReviewReactionAction,
  type CommentReactionSummary,
} from "./CommentReactions";
export type { ReviewReactionAction } from "./CommentReactions";

export interface PullRequestThread {
  id: string;
  path: string;
  start?: number | null;
  line?: number | null;
  left?: boolean;
  outdated?: boolean;
  resolved: boolean;
  hunk?: string | null;
  moreReplies?: boolean;
  comments: {
    id: string | null;
    author: string;
    reactions?: CommentReactionSummary | null;
    body: string;
    createdAt?: string | null;
    url?: string | null;
  }[];
}
export type ReviewThreadAction =
  { kind: "reply"; body: string } | { kind: "resolve" | "reopen" };
export interface PullRequestThreadsProps {
  open: boolean;
  focused?: boolean;
  onOpenChange(open: boolean): void;
  threads: readonly PullRequestThread[];
  busy?: boolean;
  error?: string;
  drafts: Readonly<Record<string, string>>;
  onDraft(id: string, body: string): void;
  onAction(id: string, action: ReviewThreadAction): Promise<boolean>;
  onEditComment?(id: string, action: GithubCommentEdit): Promise<boolean>;
  onReaction?(id: string, action: ReviewReactionAction): Promise<boolean>;
  onRefresh(): void;
  onMore?(): void;
  onOpenLink?(url: string): void;
  formatTime?(date: string): string;
  renderBody?(body: string): ReactNode;
}

function ConversationThread({
  thread,
  props,
}: {
  thread: PullRequestThread;
  props: PullRequestThreadsProps;
}) {
  const { id, path, start, line, comments, resolved } = thread;
  const root = comments[0];
  const draft = Object.hasOwn(props.drafts, id) ? (props.drafts[id] ?? "") : "";
  const [expanded, setExpanded] = useState(
    !!props.focused || !resolved || !!draft,
  );
  const [replying, setReplying] = useState(!!draft);
  const range = line
    ? ":" + (start && start !== line ? start + "–" : "") + line
    : "";
  const label = (path || "Review thread") + range;
  const link = root?.url;
  const provider = link?.startsWith("https://gitlab.com/")
    ? "GitLab"
    : "GitHub";
  return (
    <Surface
      tone="faint"
      edge="hairline"
      radius="xl"
      className="flex min-w-0 flex-col gap-2 p-3"
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <SectionHeading
          title={label}
          count={comments.length}
          as="h3"
          kind="label"
          className="min-w-0 flex-1"
          open={expanded}
          onOpenChange={setExpanded}
        />
        {resolved && <Badge tone="green">Resolved</Badge>}
        {thread.outdated && <Badge variant="outline">Outdated</Badge>}
        {link &&
          props.onOpenLink &&
          /^https:\/\/(?:github|gitlab)\.com\//i.test(link) && (
            <IconButton
              size="sm"
              label={"Open thread on " + provider + " for " + label}
              onClick={() => props.onOpenLink?.(link)}
            >
              <ExternalLink />
            </IconButton>
          )}
      </div>
      {expanded && (
        <>
          {thread.hunk && (
            <CodeBlock
              code={thread.hunk.split("\n").slice(-8).join("\n")}
              header={thread.left ? "Removed lines" : "Reviewed lines"}
            />
          )}
          {comments.map((comment, i) => (
            <div
              className={
                i
                  ? "ml-3 flex min-w-0 flex-col gap-1 border-l pl-3"
                  : "flex min-w-0 flex-col gap-1"
              }
              key={comment.id ?? i}
            >
              <div className="flex min-w-0 items-center gap-2">
                <Text size="meta" weight="medium" tone="bright">
                  {comment.author}
                </Text>
                {comment.createdAt && props.formatTime && (
                  <Text size="caption" tone="muted">
                    {props.formatTime(comment.createdAt)}
                  </Text>
                )}
              </div>
              {props.renderBody ? (
                props.renderBody(comment.body)
              ) : (
                <Text size="meta" wrap>
                  {comment.body}
                </Text>
              )}
              {comment.id &&
                comment.reactions?.canUpdate &&
                props.onEditComment && (
                  <GithubCommentEditor
                    key={"edit" + comment.reactions.revision}
                    commentId={comment.id}
                    revision={comment.reactions.revision}
                    body={comment.body}
                    viewer={comment.reactions.viewer}
                    busy={props.busy}
                    onEdit={(action) => props.onEditComment!(id, action)}
                  />
                )}
              {comment.id && comment.reactions && (
                <CommentReactions
                  key={comment.reactions.revision}
                  commentId={comment.id}
                  author={comment.author}
                  summary={comment.reactions}
                  busy={props.busy}
                  onAction={
                    props.onReaction
                      ? (action) => props.onReaction!(id, action)
                      : undefined
                  }
                />
              )}
            </div>
          ))}
          {thread.moreReplies && (
            <Text size="meta" tone="muted">
              Open this thread on {provider} for the remaining replies.
            </Text>
          )}
          {replying && (
            <Textarea
              aria-label={"Reply to " + label}
              placeholder="Reply to this discussion"
              value={draft}
              rows={2}
              disabled={props.busy}
              onChange={(event) => props.onDraft(id, event.currentTarget.value)}
            />
          )}
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {replying ? (
              <>
                <Button
                  size="sm"
                  variant="quiet"
                  disabled={props.busy}
                  onClick={() => setReplying(false)}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={props.busy || !draft.trim()}
                  onClick={async () => {
                    if (
                      await props.onAction(id, {
                        kind: "reply",
                        body: draft.trim(),
                      })
                    )
                      setReplying(false);
                  }}
                >
                  Post reply
                </Button>
              </>
            ) : (
              <>
                {!!root?.id && (
                  <Button
                    size="sm"
                    variant="quiet"
                    disabled={props.busy}
                    onClick={() => setReplying(true)}
                  >
                    {draft ? "Resume reply" : "Reply"}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={props.busy}
                  onClick={() =>
                    void props.onAction(id, {
                      kind: resolved ? "reopen" : "resolve",
                    })
                  }
                >
                  {resolved ? "Reopen thread" : "Resolve thread"}
                </Button>
              </>
            )}
          </div>
        </>
      )}
    </Surface>
  );
}

/** File discussions with their original code context and independently editable replies. */
export function PullRequestThreads(props: PullRequestThreadsProps) {
  const { threads, open, busy, error, onMore } = props;
  return (
    <section
      aria-label="Code review threads"
      className="flex min-w-0 shrink-0 flex-col gap-2"
    >
      <SectionHeading
        title="Review threads"
        kind="label"
        count={threads.length || undefined}
        open={open}
        onOpenChange={props.onOpenChange}
        action={
          open
            ? {
                label: "Refresh review threads",
                icon: RefreshCw,
                onSelect: props.onRefresh,
                disabled: busy,
              }
            : undefined
        }
      />
      {open && (
        <>
          {error && (
            <Text role="alert" wrap size="meta" tone="removed">
              {error}
            </Text>
          )}
          {threads.map((thread) => (
            <ConversationThread key={thread.id} thread={thread} props={props} />
          ))}
          {busy ? (
            <Text role="status" size="meta" tone="muted">
              Updating threads…
            </Text>
          ) : !error && !threads.length ? (
            <Text size="meta" tone="muted">
              No code review threads yet.
            </Text>
          ) : null}
          {onMore && (
            <Button size="sm" disabled={busy} onClick={onMore}>
              Load more threads
            </Button>
          )}
        </>
      )}
    </section>
  );
}
