// SPDX-License-Identifier: Apache-2.0

import { t } from "./i18n";

export const PROTECTION_REFUSAL_KEYS: Readonly<Record<string, string>> = Object.freeze({
  "document.protected-read-only": "document.protectedReadOnly",
  "document.protected-comments-only": "document.protectedCommentsOnly",
  "document.protected-tracked-changes-only": "document.protectedTrackedChangesOnly",
  "document.protected-forms-only": "document.protectedFormsOnly",
  "document.protected-formatting": "document.protectedFormatting",
  "document.protected-style-locked": "document.protectedStyleLocked",
  "document.protection-wrong-password": "protect.wrongPassword",
});

export function refusalSentence(code: string | null | undefined): string {
  return typeof code === "string" && Object.hasOwn(PROTECTION_REFUSAL_KEYS, code) ? t(PROTECTION_REFUSAL_KEYS[code]) : "";
}
