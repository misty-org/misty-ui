// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { draftRecoveryHooks, draftRecoverySlice } from "../src/editor_drafts";

/** `editor.html` line 4470: the recovered-drafts bar, from `draftRecoverySlice` (`editor_drafts.ts`). */
export function DraftRecoveryBar() {
  const { t } = useT();
  const scope = useScope();
  const firstRestore = useElementRef<HTMLButtonElement>("draftRecoveryFirstRestore");
  const shown = useSlice(draftRecoverySlice, (s) => s.shown);
  const title = useSlice(draftRecoverySlice, (s) => s.title);
  const rows = useSlice(draftRecoverySlice, (s) => s.rows);
  const hooks = draftRecoveryHooks(scope);
  return (
    <div id="draftRecoveryBar" className="draft-recovery" role="region" aria-label={t("ui.recoveredUnsavedWork.label")} hidden={!shown}>
      <span className="ms draft-recovery-icon" aria-hidden="true">
        restore_page
      </span>{" "}
      <div className="draft-recovery-body">
        <p className="draft-recovery-title" id="draftRecoveryTitle">
          {title ?? t("draftRecoveryBar.unsavedWorkRecovered")}
        </p>
        <ul className="draft-recovery-list" id="draftRecoveryList">
          {rows.map((row, at) => (
            <li key={row.slotId} className="draft-recovery-row" data-slot={row.slotId}>
              <span className="draft-recovery-name" title={row.name}>
                {row.name}
              </span>
              <span className="draft-recovery-meta">{row.detail}</span>
              <button ref={at === 0 ? firstRestore : undefined} type="button" data-draft-restore={row.slotId} aria-label={row.restoreLabel} onClick={() => hooks.restore(row.slotId)}>
                Restore
              </button>
              <button type="button" data-draft-delete={row.slotId} aria-label={row.deleteLabel} onClick={() => hooks.remove(row.slotId)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      </div>{" "}
      <button id="draftRecoveryDismiss" type="button" className="draft-recovery-dismiss" title={t("draftRecoveryBar.dismiss.title")} aria-label={t("draftRecoveryBar.dismissRecoveredWorkNotice.label")} onClick={() => hooks.dismiss()}>
        <span className="ms" aria-hidden="true">
          close
        </span>
      </button>
    </div>
  );
}
