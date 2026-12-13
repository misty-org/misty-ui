// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { collabSyncSlice } from "../src/collab_sync";
import { useSlice } from "../src/scope";

/** The shared document's sync chip beside the document-state chip, from `collabSyncSlice` (`collab_sync.ts`). */
export function CollabSyncChip() {
  const shown = useSlice(collabSyncSlice, (state) => state.shown);
  const state = useSlice(collabSyncSlice, (s) => s.state);
  const text = useSlice(collabSyncSlice, (s) => s.text);
  const title = useSlice(collabSyncSlice, (s) => s.title);
  return (
    <span id="collabSync" className="document-state" role="status" aria-live="polite" hidden={!shown} data-state={state ?? undefined} title={title ?? undefined}>
      {text}
    </span>
  );
}
