// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { FILE_PANE_HEADING_ID, filePaneSlice } from "../src/file_pane";
import { useElementRef, useSlice } from "../src/scope";

/** The header and body `#filePageDetail` shows around a panel the File page borrows (`file_pane.ts`): the pane's
 *  own title and line, then the body the panel is moved into. Nothing while the pane is Export or New, which
 *  `command_menu.ts` writes into `#filePageDetail` itself. */
export function FilePanelPane() {
  const pane = useSlice(filePaneSlice, (state) => state.pane);
  const body = useElementRef<HTMLDivElement>("filePaneBody");
  if (!pane) return null;
  return (
    <>
      <h2 id={FILE_PANE_HEADING_ID}>{pane.label}</h2>
      <p className="file-detail-sub">{pane.blurb}</p>
      <div ref={body} className="file-pane-body" />
    </>
  );
}
