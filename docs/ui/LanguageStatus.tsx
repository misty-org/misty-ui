// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { localeSlice } from "../src/locale_boot";
import { usePopoverTrigger } from "../src/popover_manager";
import { useSlice } from "../src/scope";

/** The status bar's interface language control (`editor.html`'s `#languageStatus`): it names the language in force
 *  in itself, from `localeSlice` (`locale_boot.ts`), and opens the language menu. */
export function LanguageStatus() {
  const { t } = useT();
  const trigger = usePopoverTrigger("language");
  const name = useSlice(localeSlice, (s) => s.statusName);
  const lang = useSlice(localeSlice, (s) => s.statusLang);
  return (
    <button id="languageStatus" type="button" className="footer-language" data-status-priority="2" title={t("ui.language.title")} aria-label={t("ui.language.label")} aria-haspopup="menu" aria-controls="languageMenu" {...trigger}>
      <span className="ms" aria-hidden="true">
        language
      </span>
      <span id="languageStatusLabel" className="footer-language-label" lang={lang ?? undefined}>
        {name ?? "English"}
      </span>
    </button>
  );
}
