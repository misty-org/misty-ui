// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useScope, useSlice } from "../src/scope";
import { languageSelectionHooks, languageSelectionSlice } from "../src/language_selection";

/** The status bar's text language item (`editor.html`'s `#textLanguageStatus`), from `languageSelectionSlice`
 *  (`language_selection.ts`): it names the selection's language and opens Set Language. */
export function TextLanguageStatus() {
  const { t } = useT();
  const scope = useScope();
  const hidden = useSlice(languageSelectionSlice, (s) => s.statusHidden);
  const label = useSlice(languageSelectionSlice, (s) => s.statusLabel);
  const tip = useSlice(languageSelectionSlice, (s) => s.statusTip);
  return (
    <button
      id="textLanguageStatus"
      type="button"
      className="text-language-status"
      data-status-priority="3"
      title={tip ?? t("textLanguageStatus.title")}
      aria-label={tip ?? t("textLanguageStatus.label")}
      aria-haspopup="dialog"
      hidden={hidden}
      onClick={() => languageSelectionHooks(scope).hooks?.open()}
    >
      <span className="ms" aria-hidden="true">
        translate
      </span>
      <span id="textLanguageStatusLabel" className="text-language-status-label">
        {label}
      </span>
    </button>
  );
}
