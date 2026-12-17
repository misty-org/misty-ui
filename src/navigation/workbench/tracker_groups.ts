// Adapted from T3 Code (3230a8a3). Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import {
  foldPullRequestCompletionSearch,
  toSortableTimestamp,
} from "./tracker_search";

export interface TrackerRecord {
  number: number;
  title: string;
  author: string;
  url: string;
  state: string;
  headBranch: string;
  labels: string[];
  people: string[];
  isDraft: boolean;
  createdAt: string;
  updatedAt: string;
  stats?: { additions: number; deletions: number };
}
export interface TrackerPage {
  repository: string;
  viewer: string | null;
  items: TrackerRecord[];
  next?: string | null;
  /** Total for this repository and state, before any local search filters. */
  totalCount?: number;
}
export interface TrackerProject extends TrackerPage {
  project: string;
  projectId: string;
}
type ScopedEntry = Omit<TrackerRecord, "author"> & {
  project: string;
  projectId: string;
  repository: string;
  author?: { login: string };
  viewerReviewRequested: boolean;
};
type PullRequestViewers = Map<string, string | null>;
type PullRequestInvolvement = "all" | "authored" | "reviewing";
type PullRequestGroupKey = "authored" | "reviewRequested" | "others";
type PullRequestGroup<Entry> = {
  key: PullRequestGroupKey;
  label: string;
  entries: Entry[];
};
const GROUP_LABELS: Record<PullRequestGroupKey, string> = {
  reviewRequested: "Review requested",
  authored: "Authored",
  others: "Others",
};

function normalize(value: string | null | undefined): string | null {
  const trimmed = value?.trim().toLowerCase() ?? "";
  return trimmed.length > 0 ? trimmed : null;
}

export function pullRequestEntryViewer(
  entry: ScopedEntry,
  viewers: PullRequestViewers,
): string | null {
  return normalize(viewers.get(entry.projectId));
}

function isAuthoredByViewer(
  entry: ScopedEntry,
  viewers: PullRequestViewers,
): boolean {
  const viewer = pullRequestEntryViewer(entry, viewers);
  return viewer !== null && normalize(entry.author?.login) === viewer;
}

export function matchesPullRequestQuery(
  entry: ScopedEntry,
  query: string,
): boolean {
  const normalizedQuery = foldPullRequestCompletionSearch(query.trim());
  if (normalizedQuery.length === 0) return true;
  const haystack = foldPullRequestCompletionSearch(
    `#${entry.number} ${entry.title} ${entry.repository} ${entry.headBranch} ${entry.author?.login ?? ""} ${entry.project} ${entry.labels.join(" ")} ${entry.people.join(" ")}`,
  );
  return normalizedQuery.split(/\s+/u).every((term) => haystack.includes(term));
}

export function filterPullRequestsByInvolvement<Entry extends ScopedEntry>(
  entries: ReadonlyArray<Entry>,
  viewers: PullRequestViewers,
  involvement: PullRequestInvolvement,
): ReadonlyArray<Entry> {
  if (involvement === "reviewing") {
    return entries.filter((entry) => entry.viewerReviewRequested);
  }
  if (involvement === "authored") {
    return entries.filter((entry) => isAuthoredByViewer(entry, viewers));
  }
  return entries;
}
export function groupPullRequestsByInvolvement<Entry extends ScopedEntry>(
  entries: ReadonlyArray<Entry>,
  viewers: PullRequestViewers,
): ReadonlyArray<PullRequestGroup<Entry>> {
  const buckets: Record<PullRequestGroupKey, Entry[]> = {
    reviewRequested: [],
    authored: [],
    others: [],
  };
  for (const entry of entries) {
    if (isAuthoredByViewer(entry, viewers)) {
      buckets.authored.push(entry);
    } else if (entry.viewerReviewRequested) {
      buckets.reviewRequested.push(entry);
    } else {
      buckets.others.push(entry);
    }
  }
  return (["authored", "reviewRequested", "others"] as const)
    .filter((key) => buckets[key].length > 0)
    .map((key) => ({ key, label: GROUP_LABELS[key], entries: buckets[key] }));
}

export function scorePullRequestMatch(
  entry: ScopedEntry,
  query: string,
): number {
  const needle = foldPullRequestCompletionSearch(query.trim());
  if (needle.length === 0) return 0;
  const number = needle.replace(/^#/u, "");
  if (String(entry.number) === number) return 100;

  const title = foldPullRequestCompletionSearch(entry.title);
  const terms = needle.split(/\s+/u).filter((term) => term.length > 0);
  if (title === needle) return 90;
  if (title.includes(needle)) return 80;
  if (terms.length > 1 && terms.every((term) => title.includes(term)))
    return 70;
  if (foldPullRequestCompletionSearch(entry.headBranch).includes(needle))
    return 60;
  if (
    foldPullRequestCompletionSearch(entry.author?.login ?? "").includes(needle)
  )
    return 50;
  if (foldPullRequestCompletionSearch(entry.repository).includes(needle))
    return 40;
  if (terms.some((term) => title.includes(term))) return 30;
  return 10;
}

export function rankPullRequestMatches<Entry extends ScopedEntry>(
  entries: ReadonlyArray<Entry>,
  query: string,
): ReadonlyArray<Entry> {
  if (query.trim().length === 0) return entries;
  return entries
    .map((entry) => ({ entry, score: scorePullRequestMatch(entry, query) }))
    .sort(
      (a, b) =>
        b.score - a.score || comparePullRequestsByRecency(a.entry, b.entry),
    )
    .map(({ entry }) => entry);
}

export function comparePullRequestsByRecency(
  left: ScopedEntry,
  right: ScopedEntry,
) {
  const leftUpdated = toSortableTimestamp(left.updatedAt);
  const rightUpdated = toSortableTimestamp(right.updatedAt);
  const measured = Number(leftUpdated === null) - Number(rightUpdated === null);
  if (measured !== 0) return measured;
  if (leftUpdated === null || rightUpdated === null) return 0;
  return rightUpdated - leftUpdated;
}

export function trackerGroups(
  projects: readonly TrackerProject[],
  filters: {
    involvement: string;
    label?: string;
    labels?: readonly string[];
    author?: string;
    person: string;
    query: string;
    order: string;
    draft: string;
  },
) {
  const { involvement, person, author, query, order, draft } = filters;
  const labels = filters.labels ?? (filters.label ? [filters.label] : []);
  const viewers = new Map(projects.map((p) => [p.projectId, p.viewer]));
  const entries = projects.flatMap(
    ({ project, projectId, repository, viewer, items }) =>
      items.map((item) => ({
        ...item,
        project,
        projectId,
        repository,
        author: { login: item.author },
        viewerReviewRequested:
          !!viewer &&
          item.people.some((p) => normalize(p) === normalize(viewer)),
      })),
  );
  const included = filterPullRequestsByInvolvement(
    entries,
    viewers,
    involvement === "reviewing" || involvement === "authored"
      ? involvement
      : "all",
  ).filter(
    (entry) =>
      labels.every((name) => entry.labels.includes(name)) &&
      (!author || normalize(entry.author.login) === normalize(author)) &&
      (!person || entry.people.includes(person)) &&
      (!draft || entry.isDraft === (draft === "draft")) &&
      matchesPullRequestQuery(entry, query),
  );
  included.sort((l, r) =>
    order === "created"
      ? (toSortableTimestamp(r.createdAt) ?? 0) -
        (toSortableTimestamp(l.createdAt) ?? 0)
      : comparePullRequestsByRecency(l, r),
  );
  const ranked =
    order === "involvement"
      ? rankPullRequestMatches(included, query)
      : included;
  return order === "involvement" && involvement === "all"
    ? groupPullRequestsByInvolvement(ranked, viewers)
    : [{ key: "all", label: "", entries: ranked }];
}
