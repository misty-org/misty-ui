// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";

/** `editor.html` line 2806. */
export function ChangeCaseMenu() {
  const { t } = useT();
  return (
    <div ref={useElementRef("changeCaseMenu")} id="changeCaseMenu" className="context-menu change-case-menu" hidden role="menu" aria-label={t("ui.changeCase.label")}>
      <button type="button" className="menu-item" data-case="upper" role="menuitem">
        <span className="menu-item-icon" aria-hidden="true" />
        <span className="menu-item-label">
          {t("changeCaseMenu.uppercase")}
        </span>
      </button>
      <button type="button" className="menu-item" data-case="lower" role="menuitem">
        <span className="menu-item-icon" aria-hidden="true" />
        <span className="menu-item-label">
          lowercase
        </span>
      </button>
      <button type="button" className="menu-item" data-case="title" role="menuitem">
        <span className="menu-item-icon" aria-hidden="true" />
        <span className="menu-item-label">
          {t("changeCaseMenu.capitalizeEachWord")}
        </span>
      </button>
      <button type="button" className="menu-item" data-case="sentence" role="menuitem">
        <span className="menu-item-icon" aria-hidden="true" />
        <span className="menu-item-label">
          {t("changeCaseMenu.sentenceCase")}
        </span>
      </button>
      <button type="button" className="menu-item" data-case="toggle" role="menuitem">
        <span className="menu-item-icon" aria-hidden="true" />
        <span className="menu-item-label">
          {t("changeCaseMenu.toggleCase")}
        </span>
      </button>
    </div>
  );
}
