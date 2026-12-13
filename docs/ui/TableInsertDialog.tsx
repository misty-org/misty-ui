// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { tableToolsSlice } from "../src/table_tools";
import { useTableDialogButtons } from "./TableCellsChoice";

const KEY = "tableInsert";

/** `editor.html` line 3041: Insert table by size, from `tableToolsSlice` (`table_tools.ts`). */
export function TableInsertDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay(KEY);
  const columns = useSlice(tableToolsSlice, (state) => state.insertColumns);
  const rows = useSlice(tableToolsSlice, (state) => state.insertRows);
  const columnsRef = useElementRef<HTMLInputElement>("tableInsertColumns");
  const rowsRef = useElementRef<HTMLInputElement>("tableInsertRows");
  const buttons = useTableDialogButtons(KEY);
  return (
    <div id="tableInsertDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="tableInsertTitle" aria-describedby="tableInsertDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="tableInsertTitle">{t("tableTools.insert.title")}</h2>
              <p id="tableInsertDescription">{t("tableTools.insert.description")}</p>
            </div>
          </div>
          <button id="tableInsertClose" type="button" className="dialog-close" data-dialog-cancel="" title={t("watermarkDialog.close.title")} aria-label={t("tableTools.insert.close.label")} onMouseDown={buttons.keep} onClick={buttons.cancel}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <div className="dialog-field-grid">
            <label className="dialog-field">
              {t("tableTools.insert.columns")}
              <input ref={columnsRef} id="tableInsertColumns" type="number" min="1" max="20" step="1" value={columns} inputMode="numeric" onChange={(e) => tableToolsSlice.set(scope, { insertColumns: e.currentTarget.value })} />
            </label>
            <label className="dialog-field">
              {t("tableTools.insert.rows")}
              <input ref={rowsRef} id="tableInsertRows" type="number" min="1" max="50" step="1" value={rows} inputMode="numeric" onChange={(e) => tableToolsSlice.set(scope, { insertRows: e.currentTarget.value })} />
            </label>
          </div>
          <p className="dialog-field-note">{t("tableTools.insert.limits")}</p>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button type="button" className="dialog-button" data-dialog-cancel="" onMouseDown={buttons.keep} onClick={buttons.cancel}>
              {t("watermarkDialog.cancel")}
            </button>
            <button type="button" className="dialog-button dialog-button-primary" data-dialog-apply="" onMouseDown={buttons.keep} onClick={buttons.apply}>
              {t("tableTools.insert.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
