// SPDX-License-Identifier: Apache-2.0

const GENERIC = "That edit isn't supported for this selection yet";

const HISTORY = "That history step can no longer be applied — the document is unchanged";

const HISTORY_FAILURE = /^(undo|redo) failed:/;

const EXPLAINED = /^refused: /;

const VIEWING = "Viewing mode is read-only; switch to Editing to change the document";

export interface EditErrorContext {
  editingUnavailableReason?: string;
  routeRefusal?: (code: string) => string;
}

function routed(error: unknown, context: EditErrorContext): string {
  const thrown = error as { code?: unknown } | null | undefined;
  const code = typeof thrown?.code === "string" ? thrown.code : "";
  if (!code || typeof context.routeRefusal !== "function") return "";
  return String(context.routeRefusal(code) ?? "");
}

export function mutationBlockedMessage(context: EditErrorContext = {}): string {
  return String(context.editingUnavailableReason ?? "") || VIEWING;
}

export function editRefusalMessage(error: unknown, context: EditErrorContext = {}): string {
  const unavailable = String(context.editingUnavailableReason ?? "");
  if (unavailable) return unavailable;
  const localised = routed(error, context);
  if (localised) return localised;
  const text = String((error as { message?: unknown } | null | undefined)?.message ?? error ?? "");
  if (EXPLAINED.test(text)) return text.replace(EXPLAINED, "");
  return HISTORY_FAILURE.test(text) ? HISTORY : GENERIC;
}

export function readRevision(res: { readonly revision?: number }): number | null {
  try {
    const revision = res.revision;
    return Number.isFinite(revision) ? (revision as number) : null;
  } catch {
    return null;
  }
}
