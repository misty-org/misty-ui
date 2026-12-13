// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { draftStatusSlice } from "../src/editor_drafts";
import { useSlice } from "../src/scope";

/** The footer's draft pill (`editor.html`'s `#draftStatus`), from `draftStatusSlice` (`editor_drafts.ts`). */
export function DraftStatus() {
  const text = useSlice(draftStatusSlice, (s) => s.text);
  const state = useSlice(draftStatusSlice, (s) => s.state);
  const title = useSlice(draftStatusSlice, (s) => s.title);
  return (
    <span id="draftStatus" className="draft-status" data-status-priority="3" data-draft-state={state || undefined} title={title || undefined} hidden={!text}>
      {text}
    </span>
  );
}
