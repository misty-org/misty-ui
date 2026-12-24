// The filters of a list of issues or pull requests across projects, and the views someone saved of them. A saved view
// only contains explicit filters. It cannot restore a checkout or select an item.
import { isAutomationListSearchQueryTooLarge } from "./list_controls";

export type TrackerState = "open" | "closed" | "merged" | "all";
export interface TrackerPreferences {
  query: string;
  label: string;
  /** Older saved views carry only the first label. */
  labels?: string[];
  hiddenProjects?: string[];
  author?: string;
  person: string;
  involvement: string;
  order: string;
  draft: string;
  state: TrackerState;
}
export type TrackerView = {
  id: string;
  name: string;
  preferences: TrackerPreferences;
};

export function viewFilters(prefs: TrackerPreferences) {
  const {
    label,
    labels,
    hiddenProjects,
    author,
    state: _state,
    ...rest
  } = prefs;
  return {
    ...rest,
    labels: labels ?? (label ? [label] : []),
    author: author ?? "",
    hiddenProjects: hiddenProjects ?? [],
  };
}
export type TrackerFilterValues = ReturnType<typeof viewFilters>;

export const unfiltered: TrackerFilterValues = {
  query: "",
  labels: [],
  hiddenProjects: [],
  author: "",
  person: "",
  involvement: "all",
  order: "involvement",
  draft: "",
};

/** How many filters are set, apart from the search. */
export const filterCount = (filters: TrackerFilterValues) =>
  [
    filters.author,
    filters.draft,
    filters.labels.length,
    filters.hiddenProjects.length,
    filters.person,
    filters.involvement !== "all",
    filters.order !== "involvement",
  ].filter(Boolean).length;

/** How many labels can be asked for at once. */
export const labelLimit = (prs: boolean) => (prs ? 10 : 20);

/** What a view keeps of the filters as they are. */
export const viewPreferences = (
  filters: TrackerFilterValues,
  state: TrackerState,
): TrackerPreferences => ({ ...filters, label: filters.labels[0] ?? "", state });

const SAVED_VIEW_NAME_MAX_LENGTH = 80;
export function savedViewNameError(
  name: string,
  views: readonly TrackerView[],
  editingId?: string,
) {
  const trimmed = name.trim();
  if (!trimmed) return "Enter a name for this view.";
  if (trimmed.length > SAVED_VIEW_NAME_MAX_LENGTH)
    return "Use 80 characters or fewer.";
  return views.some(
    (view) =>
      view.id !== editingId &&
      view.name.toLowerCase() === trimmed.toLowerCase(),
  )
    ? "A view with this name already exists."
    : null;
}

export function matchesView(view: TrackerView, prefs: TrackerPreferences) {
  const saved = viewFilters(view.preferences);
  const current = viewFilters(prefs);
  return (
    view.preferences.state === prefs.state &&
    (Object.keys(current) as (keyof typeof current)[]).every((key) => {
      const value = current[key];
      const previous = saved[key];
      return Array.isArray(value) && Array.isArray(previous)
        ? value.length === previous.length &&
            value.every((entry) => previous.includes(entry))
        : value === previous;
    })
  );
}

/** What a view of the filters as they are would be called. */
export const suggestedViewName = (involvement: string, prs: boolean) =>
  involvement === "reviewing"
    ? prs
      ? "PRs requesting my review"
      : "Issues assigned to me"
    : "";

/** Saves a view, or changes the name or, with `update`, the filters of one. It fails with what is wrong. */
export function withSavedView(
  views: readonly TrackerView[],
  { id, name, preferences }: TrackerView,
  editing?: { update?: boolean },
): TrackerView[] {
  const error = savedViewNameError(name, views, editing && id);
  if (error) throw new Error(error);
  if (
    (!editing || editing.update) &&
    isAutomationListSearchQueryTooLarge(preferences.query)
  )
    throw new Error("Search text exceeds 2 KB.");
  if (!editing) return [...views, { id, name, preferences }];
  if (!views.some((view) => view.id === id))
    throw new Error("This view was removed. Save it as a new view.");
  return views.map((view) =>
    view.id === id
      ? {
          ...view,
          name,
          preferences: editing.update ? preferences : view.preferences,
        }
      : view,
  );
}

function uniqueSelections(value: unknown, limit: number) {
  return (
    Array.isArray(value) &&
    value.length <= limit &&
    value.every(
      (item) => typeof item === "string" && !!item && item.length <= 2048,
    ) &&
    new Set(value).size === value.length
  );
}

/** Reads kept views. It fails when they aren't ones this version could have kept. */
export function readTrackerViews(input: unknown, prs: boolean): TrackerView[] {
  if (!Array.isArray(input)) throw new Error("Invalid views");
  const ids = new Set<string>();
  return input.map((item) => {
    const prefs: Partial<TrackerPreferences> | undefined = item?.preferences;
    if (
      typeof item?.id !== "string" ||
      !item.id ||
      ids.has(item.id) ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      item.name.length > 80 ||
      !prefs ||
      typeof prefs.query !== "string" ||
      prefs.query.length > 2048 ||
      typeof prefs.person !== "string" ||
      typeof prefs.label !== "string" ||
      (prefs.author !== undefined && typeof prefs.author !== "string") ||
      (prefs.labels !== undefined &&
        !uniqueSelections(prefs.labels, labelLimit(prs))) ||
      (prefs.hiddenProjects !== undefined &&
        !uniqueSelections(prefs.hiddenProjects, 4096)) ||
      typeof prefs.involvement !== "string" ||
      !["all", "reviewing", "authored"].includes(prefs.involvement) ||
      typeof prefs.order !== "string" ||
      !["involvement", "created", "updated"].includes(prefs.order) ||
      typeof prefs.draft !== "string" ||
      !(prs ? ["", "ready", "draft"] : [""]).includes(prefs.draft) ||
      !prefs.state ||
      !(
        prs ? ["open", "closed", "merged", "all"] : ["open", "closed", "all"]
      ).includes(prefs.state)
    )
      throw new Error("Invalid view");
    ids.add(item.id);
    const { query, person, label, involvement, order, draft, state } = prefs;
    return {
      id: item.id,
      name: item.name,
      preferences: {
        query,
        person,
        label,
        involvement,
        order,
        draft,
        state,
        ...(prefs.author ? { author: prefs.author } : {}),
        ...(prefs.labels?.length ? { labels: prefs.labels } : {}),
        ...(prefs.hiddenProjects?.length
          ? { hiddenProjects: prefs.hiddenProjects }
          : {}),
      },
    };
  });
}
