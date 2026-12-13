// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { OutlineTree } from "./OutlineTree";
import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";

/** `editor.html` line 4505. Its rows are drawn by `outline_panel.ts`; the panel is reached as
 *  `elementOf(scope, "outlinePanel")`, `"outlineClose"` and `"outlineBody"` (`outline_panel_wiring.ts`). */
export function OutlinePanel() {
  const { t } = useT();
  return (
    <aside ref={useElementRef("outlinePanel")} id="outlinePanel" className="side-panel" hidden aria-label={t("ui.outline.label2")}>
      <div className="panel-head">
        <span className="panel-title">{t("outlinePanel.outline")}</span>
        {" "}
        <button ref={useElementRef<HTMLButtonElement>("outlineClose")} id="outlineClose" type="button" className="panel-close" title={t("outlinePanel.closeOutline.title")} aria-label={t("outlinePanel.closeOutline.label")}>
          <span className="ms" aria-hidden="true">
            close
          </span>
        </button>
      </div>
      {" "}
      <div ref={useElementRef("outlineBody")} id="outlineBody" className="panel-body outline-list">
        <OutlineTree />
      </div>
    </aside>
  );
}
