// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { MouseEvent } from "react";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope } from "../src/scope";
import { splitCellButtons } from "../src/split_cell_dialog_wiring";

/** `editor.html` line 3334: Table ▸ Split cell. Opened, filled and applied by `bindSplitCellDialog`
 *  (`table_cell_chrome.ts`), which keeps writing the two fields through their refs. */
export function SplitCellDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("splitCell");
  const press = (name: string) => (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    splitCellButtons(scope).get(name)?.(e.nativeEvent);
  };
  const keep = (e: MouseEvent<HTMLButtonElement>) => e.preventDefault();
  return (
    <div id="splitCellDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="splitCellTitle" aria-describedby="splitCellDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="splitCellTitle">{t("splitCellDialog.splitCell")}</h2>
              {" "}
              <p id="splitCellDescription">{t("splitCellDialog.chooseHowManyColumns")}</p>
            </div>
          </div>
          {" "}
          <button ref={useElementRef<HTMLButtonElement>("splitCellClose")} id="splitCellClose" type="button" className="dialog-close" title={t("splitCellDialog.close.title")} aria-label={t("splitCellDialog.closeSplitCellDialog.label")} onMouseDown={keep} onClick={press("splitCellClose")}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        {" "}
        <div className="dialog-body">
          <div className="dialog-field-grid">
            <label className="dialog-field">
              {t("splitCellDialog.rows")}
              <input ref={useElementRef<HTMLInputElement>("splitCellRows")} id="splitCellRows" type="number" min="1" max="20" step="1" defaultValue="1" />
            </label>
            {" "}
            <label className="dialog-field">
              {t("splitCellDialog.columns")}
              <input ref={useElementRef<HTMLInputElement>("splitCellColumns")} id="splitCellColumns" type="number" min="1" max="20" step="1" defaultValue="2" />
            </label>
          </div>
          {" "}
          <p id="splitCellNote" className="dialog-field-note">
            {t("splitCellDialog.splitCellIntoGrid")}
          </p>
        </div>
        {" "}
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button ref={useElementRef<HTMLButtonElement>("splitCellCancel")} id="splitCellCancel" type="button" className="dialog-button" onMouseDown={keep} onClick={press("splitCellCancel")}>
              {t("splitCellDialog.cancel")}
            </button>
            <button ref={useElementRef<HTMLButtonElement>("splitCellConfirm")} id="splitCellConfirm" type="button" className="dialog-button dialog-button-primary" onMouseDown={keep} onClick={press("splitCellConfirm")}>
              {t("splitCellDialog.split")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
