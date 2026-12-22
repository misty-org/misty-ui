// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
import { t } from "./i18n";

/** `ProtectionRefusal::reason`'s codes, plus the forms-only one `misty-docs-wasm`
 *  raises → catalogue key.
 *
 *  `document.protection-unknown-level` is deliberately NOT here. Its sentence
 *  quotes the restriction token the file actually carried — "“scribble” isn't an
 *  editing restriction" — and a translated sentence with the token dropped would
 *  be less useful than the English one it replaced. A refusal that names the
 *  offending value stays as the engine wrote it until the routing seam can carry
 *  the value too. */
export const PROTECTION_REFUSAL_KEYS: Readonly<Record<string, string>> = Object.freeze({
  "document.protected-read-only": "document.protectedReadOnly",
  "document.protected-comments-only": "document.protectedCommentsOnly",
  "document.protected-tracked-changes-only": "document.protectedTrackedChangesOnly",
  "document.protected-forms-only": "document.protectedFormsOnly",
  // The SECOND axis's two, `w:formatting` and `w:locked`. Both reach a reader of
  // an ordinary file with no room, like the four above, and both are routed in the
  // same commit that made them reachable — a refusal arriving in the engine's
  // English in nineteen locales is the defect this table was built to close, and
  // adding an enforcement without its sentence would reopen it.
  "document.protected-formatting": "document.protectedFormatting",
  "document.protected-style-locked": "document.protectedStyleLocked",
  // Stop Protection with the wrong password (`review_protection.rs`). The dialog
  // checks first and says this beside the field; a host calling the engine
  // directly gets the same sentence through this route.
  "document.protection-wrong-password": "protect.wrongPassword",
});

/** The translated sentence for an engine refusal code, or "" when it has none. */
export function refusalSentence(code: string | null | undefined): string {
  return typeof code === "string" && Object.hasOwn(PROTECTION_REFUSAL_KEYS, code) ? t(PROTECTION_REFUSAL_KEYS[code]) : "";
}
