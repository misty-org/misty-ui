// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";
import { FontMenuRows, useFontMenuEmpty } from "./FontMenuRows";

/** `editor.html` line 2769. */
export function FontMenu() {
  const { t } = useT();
  const fontMenuEmpty = useFontMenuEmpty();
  return (
    <div ref={useElementRef("fontMenu")} id="fontMenu" className="context-menu font-menu" hidden role="dialog" aria-label={t("ui.font.label")}>
      <div className="font-menu-search">
        <span className="ms" aria-hidden="true">
          search
        </span>
        <input ref={useElementRef("fontMenuInput")} id="fontMenuInput" type="text" placeholder={t("fontMenu.searchFonts.placeholder")} autoComplete="off" spellCheck="false" aria-label={t("fontMenu.searchFonts.label")} aria-controls="fontMenuList" />
      </div>
      <div ref={useElementRef("fontMenuList")} id="fontMenuList" className="font-menu-list" role="listbox" aria-label={t("fontMenu.fonts.label")}>
        <FontMenuRows />
      </div>
      <div ref={useElementRef("fontMenuEmpty")} id="fontMenuEmpty" className="font-menu-empty" hidden={!fontMenuEmpty}>
        {t("fontMenu.noMatchingFonts")}
      </div>
    </div>
  );
}
