// T3 Code IssueList and PullRequestList interactions on Misty's Workbench rows.
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { useRef, useState } from "react";
import {
  ArrowLeft,
  ExternalLink,
  ListFilter,
  RefreshCw,
  X,
} from "lucide-react";
import { Button } from "../../controls/Button";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { IconButton } from "../../controls/IconButton";
import { SearchField } from "../../controls/SearchField";
import { Text } from "../../display/Text";
import { IssueStateIcon, PrStateIcon } from "../../patterns/review/ForgeStatus";
import { NavRow, NavRowLabel } from "../NavRow";
import { WorkbenchPagination } from "./WorkbenchPagination";
import {
  clampAutomationListSearchQueryInput,
  isAutomationListSearchQueryTooLarge,
  shouldHandleAutomationListSearchArrowKey,
  shouldHandleAutomationListSearchEnterKey,
} from "./list_controls";
import {
  TrackerFilters,
  type InboxFilters,
  type ProjectOption,
} from "./TrackerFilters";
import {
  viewFilters,
  TrackerViews,
  type TrackerViewStore,
} from "./TrackerViews";
export type {
  TrackerView,
  TrackerPreferences,
  TrackerViewStore,
} from "./TrackerViews";
import { trackerGroups, type TrackerProject } from "./tracker_groups";

export type {
  TrackerPage,
  TrackerRecord,
  TrackerProject,
} from "./tracker_groups";
export type TrackerState = "open" | "closed" | "merged" | "all";
export type TrackerTarget = {
  projectId: string;
  url: string;
  number: number;
  filter: TrackerState;
};
export type TrackerProblem = {
  projectId: string;
  project: string;
  message: string;
  provider?: string;
};
/** Identifies an in-memory search only. Never pass the text to a provider. */
export type TrackerScan = {
  key: string;
  hiddenProjects: readonly string[];
  active: boolean;
};
interface TrackerInboxProps {
  projectOptions?: readonly ProjectOption[];
  onScan?(scope: TrackerScan): void;
  source: "issues" | "prs";
  filter: TrackerState;
  projects: readonly TrackerProject[];
  savedViews?: TrackerViewStore;
  externalProjects?: ReadonlySet<string>;
  onProvider?(id: string): void;
  pending: number;
  problems: readonly TrackerProblem[];
  onFilter(filter: TrackerState): void;
  onOpen(target: TrackerTarget): void;
  onProject(projectId: string): void;
  onRetry(): void;
  onLoadMore?(): void;
  onRefresh?(): void;
}

const initial: InboxFilters = {
  query: "",
  choices: "",
  labels: [],
  hiddenProjects: [],
  author: "",
  person: "",
  involvement: "all",
  order: "involvement",
  draft: "",
};
const pageSize = 25;

/** Returns from a project review to the inbox with its search and page intact. */
export function TrackerBack({
  project,
  onBack,
}: {
  project: string;
  onBack(): void;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Button icon={ArrowLeft} variant="quiet" onClick={onBack}>
        All projects
      </Button>
      <Text weight="medium" className="min-w-0">
        {project}
      </Text>
    </div>
  );
}

/** Searches issues or pull requests across projects and groups results by the signed-in person’s involvement. */
export function TrackerInbox({
  source,
  filter,
  projects: loaded,
  projectOptions,
  onScan,
  savedViews,
  externalProjects,
  onProvider,
  pending,
  problems: failures,
  onFilter,
  onOpen,
  onProject,
  onRetry,
  onLoadMore,
  onRefresh,
}: TrackerInboxProps) {
  const [filters, setFilters] = useState(initial);
  const [expanded, setExpanded] = useState(false);
  const [index, setIndex] = useState(0);
  const { choices, ...preferences } = filters;
  const included = (p: ProjectOption) =>
    !filters.hiddenProjects.includes(p.projectId);
  const projects = loaded.filter(included);
  const problems = failures.filter(included);
  const options = projectOptions ?? [
    ...new Map([...loaded, ...failures].map((p) => [p.projectId, p])).values(),
  ];
  const list = useRef<HTMLDivElement>(null);
  const prs = source === "prs";
  const label = prs ? "pull requests" : "issues";
  const relevant = prs ? "Review requested" : "Assigned to me";
  const oversized = isAutomationListSearchQueryTooLarge(filters.query);
  const matches = oversized ? [] : trackerGroups(projects, filters);
  const filtered = matches.flatMap((group) =>
    group.entries.map((entry) => ({
      entry,
      group: group.key === "reviewRequested" ? relevant : group.label,
    })),
  );
  const pages = Math.ceil(filtered.length / pageSize);
  const page = Math.max(0, Math.min(index, pages - 1));
  const visible = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const update = (change: Partial<InboxFilters>) => {
    setIndex(0);
    const next = { ...filters, ...change };
    setFilters(next);
    const key = JSON.stringify(next);
    if (key === JSON.stringify(filters)) return;
    onScan?.({
      key,
      hiddenProjects: next.hiddenProjects,
      active:
        !isAutomationListSearchQueryTooLarge(next.query) &&
        !isAutomationListSearchQueryTooLarge(next.choices) &&
        !!(
          next.query.trim() ||
          next.choices.trim() ||
          next.author ||
          next.draft ||
          next.labels.length ||
          next.person ||
          next.involvement !== "all" ||
          next.order !== "involvement"
        ),
    });
  };
  const active = [
    preferences.author,
    preferences.draft,
    preferences.labels.length,
    preferences.hiddenProjects.length,
    preferences.person,
    preferences.involvement !== "all",
    preferences.order !== "involvement",
  ].filter(Boolean).length;
  const hasMore = projects.some(
    (p) =>
      p.next && !problems.some((problem) => problem.projectId === p.projectId),
  );
  const rows = projects.flatMap((p) => p.items);
  const total = projects.reduce(
    (count, p) =>
      count + (p.next ? (p.totalCount ?? Number.NaN) : p.items.length),
    0,
  );
  const partial = !!pending || !!problems.length || hasMore;
  const buttonList = () =>
    list.current?.querySelectorAll<HTMLButtonElement>("[data-entry]");
  return (
    <section
      aria-label={"All project " + label}
      className="@container flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-y-auto"
    >
      <div className="grid min-w-0 grid-cols-1 items-center gap-2 @2xl:grid-cols-2">
        <div className="flex min-w-0 items-center gap-1">
          <SearchField
            aria-label={"Search " + label}
            placeholder={"Search " + label}
            value={filters.query}
            className="min-w-0 flex-1"
            onChange={(e) =>
              update({
                query: clampAutomationListSearchQueryInput(e.target.value),
              })
            }
            onKeyDown={(e) => {
              const buttons = buttonList();
              if (!buttons?.length) return;
              if (shouldHandleAutomationListSearchArrowKey(e)) {
                e.preventDefault();
                buttons[
                  e.key === "ArrowDown" ? 0 : buttons.length - 1
                ]?.focus();
              } else if (shouldHandleAutomationListSearchEnterKey(e)) {
                e.preventDefault();
                buttons[0]?.click();
              }
            }}
          />
          {savedViews && (
            <TrackerViews
              store={savedViews}
              prs={prs}
              preferences={{
                ...preferences,
                label: filters.labels[0] ?? "",
                state: filter,
              }}
              onApply={(prefs) => {
                update({ ...viewFilters(prefs), choices: "" });
                if (prefs.state !== filter) onFilter(prefs.state);
              }}
            />
          )}
          <IconButton
            label={active ? "Filters (" + active + ")" : "Filters"}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            <ListFilter />
          </IconButton>
          {(!!active || filters.query || choices || filter !== "open") && (
            <IconButton
              label="Clear filters"
              onClick={() => {
                update(initial);
                if (filter !== "open") onFilter("open");
              }}
            >
              <X />
            </IconButton>
          )}
        </div>
        <ChoiceGroup<TrackerState>
          fill
          label="State"
          value={filter}
          onChange={(value) => {
            setIndex(0);
            onFilter(value);
          }}
          options={[
            { value: "open", label: "Open" },
            { value: "closed", label: "Closed" },
            ...(prs ? [{ value: "merged" as const, label: "Merged" }] : []),
            { value: "all", label: "All" },
          ]}
        />
      </div>
      {expanded && (
        <TrackerFilters
          projects={options}
          prs={prs}
          rows={rows}
          filters={filters}
          update={update}
        />
      )}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <Text size="meta" tone="muted" role="status">
          {filtered.length}{" "}
          {filtered.length === 1 ? (prs ? "pull request" : "issue") : label}
          {(filtered.length !== rows.length || hasMore) &&
            ", " +
              rows.length +
              (Number.isFinite(total) && total > rows.length
                ? " of " + total
                : "") +
              " loaded"}
          {partial && ", partial results"}
          {pending
            ? ", loading " +
              pending +
              (pending === 1 ? " project" : " projects")
            : ""}
        </Text>
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          {problems.length > 0 && (
            <Button
              size="sm"
              variant="quiet"
              onClick={onRetry}
              disabled={!!pending}
            >
              Retry projects
            </Button>
          )}
          {hasMore && onLoadMore && (
            <Button
              size="sm"
              onClick={onLoadMore}
              disabled={!!pending}
              aria-label={"Load more " + label}
            >
              Load more
            </Button>
          )}
          {onRefresh && (
            <IconButton
              label={"Refresh " + label}
              onClick={() => {
                setIndex(0);
                onRefresh();
              }}
            >
              <RefreshCw />
            </IconButton>
          )}
        </div>
      </div>
      {problems.map((p) => (
        <div
          className="flex min-w-0 flex-wrap items-center gap-2"
          key={p.projectId}
        >
          <Button
            size="sm"
            variant="quiet"
            onClick={() => onProject(p.projectId)}
          >
            {p.project}
          </Button>
          <Text wrap size="meta" tone="muted">
            {p.message}
          </Text>
          {p.provider && onProvider && (
            <Button
              size="sm"
              disabled={!!pending}
              onClick={() => onProvider(p.projectId)}
            >
              Read from {p.provider}
            </Button>
          )}
        </div>
      ))}
      {projects.some((p) => !p.viewer) && (
        <Text wrap size="meta" tone="muted">
          Personal filters are unavailable for projects without a provider
          identity.
        </Text>
      )}
      <div className="flex min-w-0 flex-col" ref={list}>
        {!pending && !visible.length && (
          <Text size="meta" tone="muted" className="p-2">
            {oversized
              ? "Search text exceeds 2 KB."
              : rows.length
                ? "No matching " + label + (partial ? " loaded yet" : "")
                : "No " + label + " loaded"}
          </Text>
        )}
        {visible.map(({ entry, group }, i) => {
          const name = entry.project + " #" + entry.number;
          const external = externalProjects?.has(entry.projectId);
          const date = Date.parse(entry.updatedAt);
          const subtitle = [
            name,
            entry.author?.login ? "@" + entry.author.login : "",
            ...entry.labels,
          ]
            .filter(Boolean)
            .join(" — ");
          return (
            <div
              key={JSON.stringify([entry.projectId, entry.url])}
              className="flex min-w-0 flex-col"
            >
              {!!group && group !== visible[i - 1]?.group && (
                <Text
                  size="meta"
                  weight="medium"
                  tone="muted"
                  className="px-2 py-1"
                >
                  {group}
                </Text>
              )}
              <NavRow
                tall
                tone="page"
                data-entry=""
                aria-label={
                  name +
                  ", " +
                  entry.title +
                  ", " +
                  entry.state +
                  (external ? ", open in browser" : "")
                }
                onClick={() =>
                  onOpen({
                    projectId: entry.projectId,
                    number: entry.number,
                    url: entry.url,
                    filter,
                  })
                }
                onKeyDown={(e) => {
                  if (!shouldHandleAutomationListSearchArrowKey(e)) return;
                  e.preventDefault();
                  buttonList()?.[i + (e.key === "ArrowDown" ? 1 : -1)]?.focus();
                }}
              >
                {prs ? (
                  <PrStateIcon state={entry.state} isDraft={entry.isDraft} />
                ) : (
                  <IssueStateIcon state={entry.state} />
                )}
                <span className="flex min-w-0 flex-1 flex-col items-start">
                  <NavRowLabel className="max-w-full">
                    {entry.title}
                  </NavRowLabel>
                  <Text className="max-w-full" size="meta" tone="muted">
                    {subtitle}
                  </Text>
                </span>
                {prs && entry.stats && (
                  <span className="flex shrink-0 gap-1 tabular-nums">
                    <Text size="meta" tone="added">
                      +{entry.stats.additions}
                    </Text>
                    <Text size="meta" tone="removed">
                      −{entry.stats.deletions}
                    </Text>
                  </span>
                )}
                {external && <ExternalLink aria-hidden="true" />}
                <span className="flex max-w-[36%] flex-col items-end">
                  <Text className="max-w-full capitalize" size="meta">
                    {entry.isDraft && entry.state === "open"
                      ? "Draft"
                      : entry.state}
                  </Text>
                  {Number.isFinite(date) && (
                    <Text className="max-w-full" size="caption" tone="muted">
                      {new Date(date).toLocaleDateString()}
                    </Text>
                  )}
                </span>
              </NavRow>
            </div>
          );
        })}
      </div>
      <WorkbenchPagination
        label={label}
        page={page}
        pages={pages}
        setIndex={setIndex}
      />
    </section>
  );
}
