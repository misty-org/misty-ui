// Adapted from Orca editor/conflict-review/ConflictComponents.tsx.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, TriangleAlert } from "lucide-react";
import { IconButton } from "../../controls/IconButton";
import { Button } from "../../controls/Button";
import { Text } from "../../display/Text";
import { getLargeDiffRenderLimit } from "./source-control/diff/large-diff-render-limit";
import {
  findGitConflictBlocks,
  getNextConflictNavigationIndex,
  type ConflictNavigationDirection,
} from "./conflict_blocks";

// Orca combined-diff/review-controls/combined-diff-skipped-conflicts.tsx.
export function SkippedConflictNotice({
  count,
  onReview,
}: {
  count: number;
  onReview(): void;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2 border-b px-3 py-2">
      <Text size="meta" tone="changed" className="min-w-0 flex-1" wrap>
        {count === 1
          ? "One conflicted file is reviewed separately."
          : `${count} conflicted files are reviewed separately.`}
      </Text>
      <Button variant="secondary" onClick={onReview}>
        Review conflicts
      </Button>
    </div>
  );
}

export function ConflictSection({
  title,
  lines,
}: {
  title: "Current" | "Base" | "Incoming";
  lines: string[];
}) {
  return (
    <section
      aria-label={title}
      className="flex min-w-0 flex-col gap-2 border-t p-3"
    >
      <Text
        size="control"
        weight="medium"
        tone={
          title === "Current"
            ? "working"
            : title === "Incoming"
              ? "added"
              : "muted"
        }
      >
        {title}
      </Text>
      {lines.length ? (
        <pre className="min-w-0 font-mono text-control whitespace-pre-wrap [overflow-wrap:anywhere]">
          {lines.join("\n")}
        </pre>
      ) : (
        <Text size="meta" tone="muted">
          No lines
        </Text>
      )}
    </section>
  );
}

export function GitConflictReview({
  path,
  source,
  content,
  unavailable,
  onResolve,
  children,
}: {
  path: string;
  source: "file" | "patch";
  content: string;
  unavailable?: string;
  onResolve?(path: string): void;
  /** The original diff remains accessible even when a file lacks markers. */
  children: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [showDiff, setShowDiff] = useState(false);
  const blocks = useMemo(
    () =>
      getLargeDiffRenderLimit({ originalContent: "", modifiedContent: content })
        .limited
        ? null
        : findGitConflictBlocks(content, source),
    [content, source],
  );
  const currentIndex = blocks?.[index] ? index : 0;
  const block = blocks?.[currentIndex];
  const total = blocks?.length ?? 0;
  const jump = (direction: ConflictNavigationDirection) => {
    setIndex(
      getNextConflictNavigationIndex({ direction, currentIndex, total }) ?? 0,
    );
  };
  return (
    <section
      aria-label="Conflict review"
      className="flex min-h-0 min-w-0 flex-1 flex-col"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2 border-b p-2">
        <Text
          size="control"
          tone="changed"
          bare
          className="flex shrink-0 items-center gap-1"
        >
          <TriangleAlert aria-hidden /> Unmerged
        </Text>
        <Text
          size="control"
          weight="medium"
          className="min-w-0 flex-1"
          title={path}
        >
          {path}
        </Text>
        {block && (
          <Button variant="quiet" onClick={() => setShowDiff(!showDiff)}>
            {showDiff ? "Review conflicts" : "Show diff"}
          </Button>
        )}
        {onResolve && (
          <Button variant="secondary" onClick={() => onResolve(path)}>
            Resolve
          </Button>
        )}
      </div>
      {!block && (
        <Text size="meta" tone="muted" wrap className="border-b p-3">
          {unavailable ??
            (!blocks
              ? "This file is too large for conflict navigation."
              : source === "file"
                ? "No complete conflict markers in the saved file. Git still reports it as unmerged."
                : "No complete conflict markers in this diff. Check the file in your checkout.")}
        </Text>
      )}
      {block && !showDiff ? (
        <>
          <div className="flex flex-wrap items-center gap-1 px-3 py-1">
            <Text
              size="meta"
              tone="muted"
              bare
              role="status"
              className="min-w-0 flex-1 tabular-nums"
            >
              {source === "file" ? "Saved file" : "Diff"}, conflict{" "}
              {currentIndex + 1} of {total}, lines {block.startLine}–
              {block.endLine}
            </Text>
            {total > 1 && (
              <>
                <IconButton
                  label="Previous conflict"
                  onClick={() => jump("previous")}
                >
                  <ChevronUp />
                </IconButton>
                <IconButton label="Next conflict" onClick={() => jump("next")}>
                  <ChevronDown />
                </IconButton>
              </>
            )}
          </div>
          <div
            key={block.startLine}
            className="misty-scrollbar-stable min-h-0 flex-1 overflow-y-auto"
          >
            <ConflictSection title="Current" lines={block.current} />
            {block.base && <ConflictSection title="Base" lines={block.base} />}
            <ConflictSection title="Incoming" lines={block.incoming} />
          </div>
        </>
      ) : (
        children
      )}
    </section>
  );
}
