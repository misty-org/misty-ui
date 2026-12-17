// Adapted from T3 Code client-runtime/scheduledTaskWebhook.ts (3230a8a3).
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import type {
  WebhookTriggerDraft,
  WebhookTriggerFilter,
  WebhookTriggerRow,
  WebhookTriggersProps,
} from "./webhook_types";

type FilterOp = WebhookTriggerFilter["op"];
export interface WebhookFilterDraft {
  readonly id: string;
  readonly path: string;
  readonly op: FilterOp;
  readonly value: string;
}
export const maxFilters = 16;
export const filterChoices: readonly { value: FilterOp; label: string }[] = [
  { value: "equals", label: "Equals" },
  { value: "notEquals", label: "Does not equal" },
  { value: "in", label: "Is one of" },
  { value: "startsWith", label: "Starts with" },
  { value: "exists", label: "Exists" },
];

let lastFilterId = 0;
export function emptyFilter(): WebhookFilterDraft {
  return { id: "filter-" + ++lastFilterId, path: "", op: "equals", value: "" };
}
export function filterDrafts(
  filters: readonly WebhookTriggerFilter[],
): WebhookFilterDraft[] {
  return filters.map((filter) => ({
    ...emptyFilter(),
    path: filter.path,
    op: filter.op,
    value:
      filter.op === "exists"
        ? ""
        : filter.op === "in"
          ? filter.value.join(", ")
          : filter.value,
  }));
}

// Only the JSON body is signed. Headers and query parameters are never filter paths.
function isBodyPath(path: string) {
  return (
    path.length <= 256 && /^body(?:\.[A-Za-z0-9_-]+(?:\[\])?){0,15}$/.test(path)
  );
}
export function parseFilters(
  drafts: readonly WebhookFilterDraft[],
): { filters: WebhookTriggerFilter[] } | { error: string } {
  if (drafts.length > maxFilters) return { error: "Use up to 16 filters." };
  const filters: WebhookTriggerFilter[] = [];
  for (const [index, draft] of drafts.entries()) {
    const path = draft.path.trim();
    if (!isBodyPath(path))
      return {
        error:
          "Filter " +
          (index + 1) +
          " needs a signed body path, such as body.labels[].name.",
      };
    if (draft.op === "exists") filters.push({ path, op: draft.op });
    else if (draft.op === "in") {
      const value = draft.value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
      if (!value.length)
        return {
          error: "Filter " + (index + 1) + " needs at least one value.",
        };
      filters.push({ path, op: draft.op, value });
    } else if (
      draft.op === "equals" ||
      draft.op === "notEquals" ||
      draft.op === "startsWith"
    )
      filters.push({ path, op: draft.op, value: draft.value });
    else
      return { error: "Choose a comparison for filter " + (index + 1) + "." };
  }
  return { filters };
}

export type WebhookForm = Omit<
  WebhookTriggerDraft,
  "filters" | "eventTypes"
> & {
  eventNames: string;
  filters: readonly WebhookFilterDraft[];
};
export function webhookForm(row?: WebhookTriggerRow): WebhookForm {
  return {
    name: row?.name ?? "",
    prompt: row?.prompt ?? "",
    channelId: row?.channelId ?? "",
    deviceId: row?.deviceId ?? "",
    enabled: row?.enabled ?? false,
    eventNames: row
      ? row.eventTypes?.length
        ? row.eventTypes.join(", ")
        : "*"
      : "push",
    branchFilter: row?.branchFilter ?? "",
    filters: filterDrafts(row?.filters ?? []),
  };
}
export type Targets = Pick<WebhookTriggersProps, "channels" | "devices">;
export function targetIssue(
  form: { channelId: string; deviceId: string },
  { channels, devices }: Targets,
) {
  if (
    !form.channelId ||
    !channels.some(
      (choice) => choice.value === form.channelId && !choice.disabled,
    )
  )
    return "Choose an available private agent chat.";
  if (
    !form.deviceId ||
    !devices.some(
      (choice) => choice.value === form.deviceId && !choice.disabled,
    )
  )
    return "Choose an available computer.";
}
export function parseWebhook(
  form: WebhookForm,
  targets: Targets,
): { draft: WebhookTriggerDraft } | { error: string } {
  const name = form.name.trim(),
    prompt = form.prompt.trim();
  if (!name || Array.from(name).length > 120)
    return { error: "Use a name up to 120 characters." };
  const unavailable = targetIssue(form, targets);
  if (unavailable) return { error: unavailable };
  const eventTypes = [
    ...new Set(
      form.eventNames
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  ];
  if (
    !eventTypes.length ||
    eventTypes.length > 32 ||
    eventTypes.some(
      (event) => event !== "*" && !/^[A-Za-z0-9_.-]{1,64}$/.test(event),
    ) ||
    (eventTypes.includes("*") && eventTypes.length > 1)
  )
    return {
      error:
        "Enter up to 32 event names of 64 characters each, or * by itself.",
    };
  const branchFilter = form.branchFilter?.trim() ?? "";
  if (
    Array.from(branchFilter).length > 256 ||
    !/^[^*\s]*\*?$/.test(branchFilter)
  )
    return {
      error:
        "Enter an exact branch or prefix ending in * within 256 characters.",
    };
  const parsed = parseFilters(form.filters);
  if ("error" in parsed) return parsed;
  if (!prompt || Array.from(prompt).length > 4000)
    return { error: "Write a prompt up to 4,000 characters." };
  const placeholder = /\{\{([^{}]*)\}\}/g;
  if (/\{\{|\}\}/.test(prompt.replace(placeholder, "")))
    return {
      error: "Close every prompt placeholder with matching double braces.",
    };
  let count = 0;
  for (const [, key] of prompt.matchAll(placeholder)) {
    if (++count > 32) return { error: "Use up to 32 prompt placeholders." };
    const field = key.trim();
    if (!["event", "payload"].includes(field) && !isBodyPath(field))
      return {
        error:
          "Use event, payload or a signed body field in prompt placeholders.",
      };
  }
  const draft = {
    name,
    prompt,
    channelId: form.channelId,
    deviceId: form.deviceId,
    enabled: form.enabled,
    filters: parsed.filters,
    eventTypes,
    branchFilter,
  };
  if (new TextEncoder().encode(JSON.stringify(draft)).length > 65536)
    return { error: "Shorten the prompt or filters to fit within 64 KiB." };
  return { draft };
}
