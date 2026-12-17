// Adapted from Orca automations/listing. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
export type AutomationListArrowKey = "ArrowUp" | "ArrowDown";

export function isAutomationListArrowKey(key: string): key is AutomationListArrowKey {
  return key === "ArrowUp" || key === "ArrowDown";
}

export function shouldHandleAutomationListSearchArrowKey(event: {
  key: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  nativeEvent: { isComposing: boolean };
}): boolean {
  return (
    isAutomationListArrowKey(event.key) &&
    !event.nativeEvent.isComposing &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey
  );
}

export function shouldHandleAutomationListSearchEnterKey(event: {
  key: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  nativeEvent: { isComposing: boolean };
}): boolean {
  return (
    event.key === "Enter" &&
    !event.nativeEvent.isComposing &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey
  );
}

export type AutomationListSortField = "name" | "lastRun";
export type AutomationListSortDirection = "asc" | "desc";

export type AutomationListSort = {
  field: AutomationListSortField;
  direction: AutomationListSortDirection;
};
export function defaultAutomationListSortDirection(
  field: AutomationListSortField,
): AutomationListSortDirection {
  return field === "lastRun" ? "desc" : "asc";
}
export function nextAutomationListSort(
  current: AutomationListSort | null,
  field: AutomationListSortField,
): AutomationListSort {
  if (current?.field !== field) {
    return { field, direction: defaultAutomationListSortDirection(field) };
  }
  return {
    field,
    direction: current.direction === "asc" ? "desc" : "asc",
  };
}
function isClipboardTextByteLengthOverLimit(value: string, max: number) {
  return value.length > max || new TextEncoder().encode(value).length > max;
}
/** Pasted queries above this are rejected so filtering never runs on unbounded input. */
export const AUTOMATION_LIST_SEARCH_QUERY_MAX_BYTES = 2 * 1024;

export type AutomationListSearchQueryResolution =
  { status: "inactive" } | { status: "too_large" } | { status: "active"; query: string };

export function isAutomationListSearchQueryTooLarge(
  rawQuery: string,
  maxBytes = AUTOMATION_LIST_SEARCH_QUERY_MAX_BYTES,
): boolean {
  return isClipboardTextByteLengthOverLimit(rawQuery, maxBytes);
}

/** Keep at most maxBytes+1 code units for the byte-limit check; discard the rest before storing a multi-MB paste. */
export function clampAutomationListSearchQueryInput(
  rawQuery: string,
  maxBytes = AUTOMATION_LIST_SEARCH_QUERY_MAX_BYTES,
): string {
  const maxStoredCodeUnits = maxBytes + 1;
  if (rawQuery.length <= maxStoredCodeUnits) {
    return rawQuery;
  }
  return rawQuery.slice(0, maxStoredCodeUnits);
}

export function resolveAutomationListSearchQuery(
  rawQuery: string,
  maxBytes = AUTOMATION_LIST_SEARCH_QUERY_MAX_BYTES,
): AutomationListSearchQueryResolution {
  // Why: length pre-check short-circuits multi-MB pastes before UTF-8 scan.
  if (isClipboardTextByteLengthOverLimit(rawQuery, maxBytes)) {
    return { status: "too_large" };
  }
  const query = rawQuery.trim().toLowerCase();
  if (!query) {
    return { status: "inactive" };
  }
  return { status: "active", query };
}
