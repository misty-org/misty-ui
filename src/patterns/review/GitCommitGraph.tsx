import { useLayoutEffect, useMemo, useRef } from "react";
import { GitCommitMenu, type GitCommitActions } from "./GitCommitMenu";
import { GitBranch, Tag } from "lucide-react";
import { OptionSelect } from "../../controls/OptionSelect";
import { Button } from "../../controls/Button";
import { CopyButton } from "../../controls/CopyButton";
import { Pressable } from "../../controls/Pressable";
import { Text } from "../../display/Text";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { GitHistoryGraphSvg } from "./source-control/history/GitHistoryGraphSvg";
import {
  buildDefaultGitHistoryColorMap,
  buildGitHistoryViewModels,
} from "./source-control/history/git-history-graph";
import { parseGitDecorationRefs } from "./source-control/history/git-history-decorations";

export interface CommitGraphEntry {
  sha: string;
  shortSha: string;
  subject: string;
  author: string;
  dateIso: string;
  parentIds?: string[];
  decorations?: string;
  body?: string;
}

function references(commit: CommitGraphEntry) {
  return parseGitDecorationRefs(commit.decorations ?? "", commit.sha, ", ");
}

function DecorationMark({ tag }: { tag: boolean }) {
  const Icon = tag ? Tag : GitBranch;
  return <Icon aria-hidden size={12} className="size-(--ui-icon-detail)" />;
}

function rowsFor(commits: readonly CommitGraphEntry[]) {
  const items = commits.map((commit) => ({
    id: commit.sha,
    displayId: commit.shortSha,
    subject: commit.subject,
    message: commit.body || commit.subject,
    author: commit.author,
    parentIds: commit.parentIds ?? [],
    references: references(commit),
  }));
  const tip = commits[0];
  const currentRef = tip && {
    id:
      tip.decorations?.match(/(?:^|, )HEAD -> ([^ ]+?)(?:, |$)/)?.[1] ?? "HEAD",
    name: "HEAD",
    revision: tip.sha,
  };
  const remoteRef = items
    .flatMap((item) => item.references)
    .find((ref) => ref.category === "remote branches");
  return buildGitHistoryViewModels(
    items,
    buildDefaultGitHistoryColorMap({ currentRef, remoteRef }),
    currentRef,
    remoteRef,
  );
}

/** Use a continuous lane for each parent. Never wire across rows omitted by a text filter. */
export function GitCommitGraph({
  commits,
  selected,
  onSelect,
  formatDate,
  actions,
}: {
  actions?: GitCommitActions;
  commits: readonly CommitGraphEntry[];
  selected?: string;
  onSelect(sha: string): void;
  formatDate?(iso: string): string;
}) {
  const rows = useMemo(() => rowsFor(commits), [commits]);
  const width = useMemo(
    () =>
      11 *
      (1 +
        rows.reduce(
          (maximum, row) =>
            Math.max(
              maximum,
              row.inputSwimlanes.length,
              row.outputSwimlanes.length,
            ),
          1,
        )),
    [rows],
  );
  const active = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    active.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [selected]);
  return (
    <div
      role="group"
      aria-label="Commit graph"
      className="@container/graph min-w-0 overflow-x-auto"
    >
      <div className="flex flex-col" style={{ minWidth: width + 96 }}>
        {rows.map(({ historyItem: item, ...lanes }, index) => {
          const commit = commits[index]!;
          const chosen = selected === item.id;
          const refs = item.references ?? [];
          const shown = refs.slice(0, 2);
          const date = commit.dateIso && formatDate?.(commit.dateIso);
          return (
            <GitCommitMenu key={item.id} commit={commit} {...actions}>
              <Pressable
                ref={chosen ? active : undefined}
                wash="row"
                selected={chosen}
                aria-label={[
                  item.subject,
                  item.author,
                  item.displayId,
                  ...refs.map((ref) => ref.name),
                  date,
                ]
                  .filter(Boolean)
                  .join(", ")}
                className="flex min-w-0 shrink-0 items-center gap-1.5 rounded-md pr-2 text-left text-control"
                onClick={() => onSelect(item.id)}
                onKeyDown={(event) => {
                  const next =
                    event.key === "ArrowDown"
                      ? index + 1
                      : event.key === "ArrowUp"
                        ? index - 1
                        : undefined;
                  if (next === undefined) return;
                  event.preventDefault();
                  const target = commits[next];
                  if (!target) return;
                  const neighbor = (
                    next > index
                      ? event.currentTarget.nextElementSibling
                      : event.currentTarget.previousElementSibling
                  ) as HTMLElement | null;
                  neighbor?.focus();
                  onSelect(target.sha);
                }}
              >
                <span style={{ width }} className="flex shrink-0">
                  <GitHistoryGraphSvg
                    viewModel={{ historyItem: item, ...lanes }}
                  />
                </span>
                {shown.length > 0 && (
                  <span className="hidden max-w-[45%] items-center gap-1.5 text-meta text-tone-teal @2xs/graph:flex">
                    {shown.map((ref) => (
                      <span
                        key={ref.id}
                        className="flex min-w-0 items-center gap-1"
                      >
                        <DecorationMark tag={ref.category === "tags"} />
                        <OverflowFadeText full>{ref.name}</OverflowFadeText>
                      </span>
                    ))}
                    {refs.length > shown.length && (
                      <Text size="meta" tone="muted" className="shrink-0">
                        +{refs.length - shown.length}
                      </Text>
                    )}
                  </span>
                )}
                <OverflowFadeText full className="min-w-0 flex-1">
                  {item.subject}
                </OverflowFadeText>
                <OverflowFadeText
                  className="hidden w-24 text-meta text-cream-muted @lg/graph:block"
                  full
                >
                  {item.author}
                </OverflowFadeText>
                <Text
                  size="meta"
                  tone="muted"
                  className="hidden shrink-0 font-mono @xs/graph:block"
                >
                  {item.displayId}
                </Text>
                {date && (
                  <Text
                    size="meta"
                    tone="muted"
                    className="hidden w-24 shrink-0 @2xl/graph:block"
                  >
                    {date}
                  </Text>
                )}
              </Pressable>
            </GitCommitMenu>
          );
        })}
      </div>
    </div>
  );
}

/** Inspect a commit without losing the current place in the history. */
export function GitCommitDetails({
  commit,
  onParent,
  parentLoaded,
  comparison,
  actions,
}: {
  actions?: GitCommitActions;
  commit: CommitGraphEntry;
  onParent(sha: string): void;
  parentLoaded(sha: string): boolean;
  comparison?: { parentNumber: number; onChange(number: number): void };
}) {
  const refs = references(commit);
  return (
    <div className="flex max-h-36 min-w-0 shrink-0 flex-col gap-1 overflow-y-auto px-3 pb-2">
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        <Text size="meta" tone="muted" className="font-mono">
          {commit.shortSha}
        </Text>
        <CopyButton size="sm" value={commit.sha} label="Copy commit hash" />
        <GitCommitMenu commit={commit} {...actions} />
        {refs.map((ref) => (
          <span
            key={ref.id}
            className="inline-flex min-w-0 max-w-full items-center gap-1 rounded-md bg-charcoal-hover px-1.5 text-meta"
          >
            <DecorationMark tag={ref.category === "tags"} />
            <OverflowFadeText full>{ref.name}</OverflowFadeText>
          </span>
        ))}
      </div>
      {!!commit.parentIds?.length && (
        <div className="flex flex-wrap items-center gap-1">
          <Text size="meta" tone="muted">
            {commit.parentIds.length === 1 ? "Parent" : "Parents"}
          </Text>
          {commit.parentIds.map((parent) =>
            parentLoaded(parent) ? (
              <Button
                key={parent}
                variant="quiet"
                size="sm"
                onClick={() => onParent(parent)}
                aria-label={`View parent ${parent.slice(0, 7)}`}
              >
                {parent.slice(0, 7)}
              </Button>
            ) : (
              <span
                key={parent}
                className="inline-flex items-center gap-1 text-meta"
              >
                {parent.slice(0, 7)}
                <CopyButton
                  size="sm"
                  value={parent}
                  label={`Copy parent hash ${parent.slice(0, 7)}`}
                />
              </span>
            ),
          )}
        </div>
      )}
      {comparison && commit.parentIds && commit.parentIds.length > 1 && (
        <OptionSelect
          aria-label="Compare against merge parent"
          value={String(comparison.parentNumber)}
          onValueChange={(value) => comparison.onChange(Number(value))}
          options={commit.parentIds.map((sha, index) => ({
            value: String(index + 1),
            label: `Compare with parent ${index + 1} (${sha.slice(0, 7)})`,
          }))}
        />
      )}
      {commit.body && (
        <Text
          size="meta"
          tone="muted"
          className="whitespace-pre-wrap [overflow-wrap:anywhere]"
          wrap
        >
          {commit.body}
        </Text>
      )}
    </div>
  );
}
