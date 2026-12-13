// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef, useScope } from "../src/scope";
import { filePageHooks } from "../src/editor_file_page";
import { FilePanelPane } from "./FilePanelPane";
import { FileDetail } from "./FileDetail";
import { CommandRows } from "./kit/CommandRows";

/** `editor.html` line 1636: the ribbon's File page. Its rows and panes are built in `#filePageBody` and
 *  `#filePageDetail` from `command_menu.ts`'s slices and `file_pane.ts`; the ribbon's tabs show and hide it. */
export function PanelFile() {
  const scope = useScope();
  const back = useElementRef<HTMLButtonElement>("filePageBack");
  const body = useElementRef<HTMLDivElement>("filePageBody");
  const detail = useElementRef<HTMLDivElement>("filePageDetail");
  return (
    <div id="panelFile" className="ribbon-panel file-page" data-panel="file" role="tabpanel" aria-labelledby="tabFile" hidden>
      <div className="file-page-inner">
        <button ref={back} id="filePageBack" type="button" className="file-page-item file-page-back" onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.preventDefault(); filePageHooks(scope).back?.(); }}>
          <span className="file-page-item-label">
            <span className="ms" aria-hidden="true">
              arrow_back
            </span>
            Back to document
          </span>
        </button>
        <hr className="file-page-rule" />
        <div ref={body} id="filePageBody" className="file-page-body">
          <CommandRows surface="filePage" />
        </div>
      </div>
      <div ref={detail} id="filePageDetail" className="file-page-detail" aria-live="polite"><FileDetail /><FilePanelPane /></div>
    </div>
  );
}
