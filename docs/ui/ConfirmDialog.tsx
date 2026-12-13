// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { confirmHooks, confirmSlice } from "../src/confirm_dialog";

/** `editor.html` line 3360: the one yes/no question, from `confirmSlice` (`confirm_dialog.ts`). */
export function ConfirmDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("confirm");
  const cancel = useElementRef<HTMLButtonElement>("confirmCancel");
  const state = useSlice(confirmSlice, (s) => s);
  const finish = (value: boolean) => confirmHooks(scope).finish(value);
  return (
    <div id="confirmDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="confirmTitle" aria-describedby="confirmDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <span className="ms dialog-heading-icon" id="confirmIcon" aria-hidden="true">
              {state.icon}
            </span>
            <div>
              <h2 id="confirmTitle">{state.title ?? t("confirmDialog.areYouSure")}</h2>
              <p id="confirmDescription">{state.message}</p>
            </div>
          </div>
          <button id="confirmClose" type="button" className="dialog-close" title={t("confirmDialog.close.title")} aria-label={t("confirmDialog.closeConfirmationDialog.label")} onClick={() => finish(false)}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <footer className="dialog-foot">
          <span className="dialog-note" id="confirmNote" data-foot-note="confirm">
            {state.note}
          </span>
          <div className="dialog-actions">
            <button ref={cancel} id="confirmCancel" type="button" className="dialog-button" onClick={() => finish(false)}>
              {state.cancelLabel ?? t("confirmDialog.cancel")}
            </button>
            <button id="confirmAccept" type="button" className="dialog-button dialog-button-primary" onClick={() => finish(true)}>
              {state.confirmLabel ?? t("confirmDialog.ok")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
