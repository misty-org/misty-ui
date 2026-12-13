// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";
import { PagesPanelBody } from "./PagesPanelBody";

/** `editor.html` line 4512. Its open state (`hidden`) and its close button are `pages_panel.ts`'s, which reaches them as `elementOf(scope, "pagesPanel")` and `"pagesClose"`. */
export function PagesPanel() {
  const { t } = useT();
  return (
    <aside ref={useElementRef("pagesPanel")} id="pagesPanel" className="side-panel pages-panel" hidden aria-label={t("ui.pages.label2")}>
      <div className="panel-head">
        <span className="panel-title">
          {t("pagesPanel.pages")}
        </span>
        <button ref={useElementRef<HTMLButtonElement>("pagesClose")} id="pagesClose" type="button" className="panel-close" title={t("pagesPanel.closePages.title")} aria-label={t("pagesPanel.closePages.label")}>
          <span className="ms" aria-hidden="true">
            close
          </span>
        </button>
      </div>
      <div ref={useElementRef("pagesBody")} id="pagesBody" className="panel-body pages-grid">
        <PagesPanelBody />
      </div>
    </aside>
  );
}
