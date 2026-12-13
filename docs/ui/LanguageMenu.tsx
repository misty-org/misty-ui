// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { useT } from "../src/localize";
import { localeHooks, localeSlice } from "../src/locale_boot";
import { menuArrowKeys } from "../src/menu_keys";
import { usePopoverMenu } from "../src/popover_manager";
import { useScope, useSlice } from "../src/scope";

/** `editor.html` line 2861: the footer's interface language menu, its rows from `localeSlice` (`locale_boot.ts`). */
export function LanguageMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("language");
  const rows = useSlice(localeSlice, (s) => s.menuRows);
  // Arrow keys walk the list (`menu_keys.mjs`): with twenty rows Tab alone is
  // not an answer, and the ends wrap.
  const list = useCallback((element: HTMLDivElement | null) => {
    if (element) menuArrowKeys(element, ".language-option");
  }, []);
  return (
    <div id="languageMenu" className="context-menu language-menu" {...menu}>
      <div ref={list} id="languageMenuList" className="language-menu-list" role="menu" aria-label={t("settings.language.label")}>
        {rows.map((row) => (
          <button key={row.tag} type="button" className="menu-item language-option" role="menuitemradio" aria-checked={row.checked} data-lang={row.tag} onClick={() => localeHooks(scope).pick?.(row.tag)}>
            <span className="menu-check" aria-hidden="true" />
            {/* The endonym is written in its own language, so the row says so. Without
                `lang` the browser picks a fallback font from the INTERFACE's language,
                and a reader hunting for their own script can be handed tofu or the wrong
                Han variant — precisely the row they have to be able to recognise. */}
            <span className="menu-item-label" lang={row.tag || undefined}>
              {row.text}
            </span>
          </button>
        ))}
      </div>{" "}
      <p className="settings-note language-menu-note">{t("settings.language.note")}</p>
    </div>
  );
}
