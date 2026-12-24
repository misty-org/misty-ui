// What a Linear or Jira issue is and what may be changed about it. The desktop and the phone draw the same editor
// from this, so both keep to the same rules.

export type ExternalTrackerProvider = "linear" | "jira";
export interface ExternalTrackerIssue {
  id?: string;
  trackerRef: string;
  linked: boolean;
  key: string;
  title: string;
  description?: string | null;
  assignee?: string | null;
  state: string;
  priority?: string | null;
  url: string;
}

export type ExternalIssueTarget =
  { kind: "create"; key: string } | { kind: "edit"; key: string; id: string };
export type ExternalIssueSnapshot = {
  viewer: string;
  project: string;
  title: string;
  description: string | null;
  priority: number | null;
  types: { id: string; name: string }[];
  workflow?: {
    id: string;
    name: string;
    options: { id: string; name: string; toId: string; to: string }[];
  } | null;
  revision: string;
  ticket: string;
};
export type ExternalIssueChange = Pick<
  ExternalIssueSnapshot,
  "revision" | "ticket" | "title" | "description" | "priority"
> & {
  target: ExternalIssueTarget;
  issueType: string | null;
  transitionId?: string;
};

export const externalTrackerName = (provider: ExternalTrackerProvider) =>
  provider === "linear" ? "Linear" : "Jira";
export const externalPriorities = ["No priority", "Urgent", "High", "Medium", "Low"];
export const EXTERNAL_TITLE_LIMIT = 255;

/** A team's or a project's key, as it starts its issues. */
export const validExternalKey = (key: string) =>
  /^(?=[A-Z0-9_]*[A-Z])[A-Z0-9][A-Z0-9_]{0,63}$/.test(key.trim().toUpperCase());

/** What an editor starts from. A single issue type is picked already. */
export function startedChange(
  target: ExternalIssueTarget,
  source: ExternalIssueSnapshot,
): ExternalIssueChange {
  const { ticket, revision, title, description, priority, types } = source;
  return {
    target,
    ticket,
    revision,
    title,
    description,
    priority,
    issueType: types.length === 1 ? types[0]!.id : null,
  };
}

/** What a draft changes, and whether it can be saved. Jira moves an issue apart from its text. */
export function externalIssueEdits(
  provider: ExternalTrackerProvider,
  source: ExternalIssueSnapshot | undefined,
  draft: ExternalIssueChange | undefined,
) {
  const workflow = draft?.target.kind === "edit" ? source?.workflow : undefined;
  const transition = workflow?.options.find((row) => row.id === draft?.transitionId);
  const title = draft?.title === source?.title ? draft?.title : draft?.title.trim();
  const fieldsChanged = !!(
    source &&
    draft &&
    (source.title !== title ||
      source.description !== draft.description ||
      source.priority !== draft.priority)
  );
  const jiraMove = provider === "jira" && !!transition;
  const oversized = new TextEncoder().encode(draft?.description || "").length > 32000;
  const valid = !!(
    !oversized &&
    (fieldsChanged || transition) &&
    (!draft?.transitionId || transition) &&
    !(fieldsChanged && jiraMove) &&
    draft?.title.trim() &&
    (!source?.types.length || draft.issueType)
  );
  return { workflow, transition, title, fieldsChanged, jiraMove, oversized, valid };
}

/** How a status is named where it is picked. */
export const transitionLabel = ({ name, to }: { name: string; to: string }) =>
  name === to ? to : name + " → " + to;

export const externalIssueWords = {
  unread: (provider: ExternalTrackerProvider, creating: boolean) =>
    "Couldn’t read this " +
    (creating ? (provider === "linear" ? "team" : "project") : "issue") +
    ". Check the key and your tracker permissions.",
  unsure: (provider: ExternalTrackerProvider) =>
    "Couldn’t verify the change. Your draft is still here. Check " +
    externalTrackerName(provider) +
    " before reopening the editor to avoid a duplicate.",
  statusApart:
    "Change status separately from text edits. Use Jira for transitions that require additional fields.",
  richText:
    "The original description has rich formatting or is too long. Editing the title leaves it intact.",
  oversized: "Keep the description under 32 KB.",
};
