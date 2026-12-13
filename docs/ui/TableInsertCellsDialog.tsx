// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useScope, useSlice } from "../src/scope";
import { tableToolsSlice } from "../src/table_tools";
import { TableToolsRadio, useTableDialogButtons } from "./TableCellsChoice";

const KEY = "tableInsertCells";

const CHOICES = [
  ["right", "tableTools.shift.right"],
  ["down", "tableTools.shift.down"],
  ["row", "tableTools.shift.insertRow"],
  ["column", "tableTools.shift.insertColumn"],
] as const;

/** `editor.html` line 3138: Insert cells, from `tableToolsSlice` (`table_tools.ts`). */
export function TableInsertCellsDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay(KEY);
  const buttons = useTableDialogButtons(KEY);
  const shift = useSlice(tableToolsSlice, (state) => state.insertShift);
  return (
    <div id="tableInsertCellsDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="tableInsertCellsTitle" aria-describedby="tableInsertCellsDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="tableInsertCellsTitle">{t("tableTools.insertCells.title")}</h2>
              <p id="tableInsertCellsDescription">{t("tableTools.insertCells.descriptionShort")}</p>
            </div>
          </div>
          <button id="tableInsertCellsClose" type="button" className="dialog-close" data-dialog-cancel="" title={t("watermarkDialog.close.title")} aria-label={t("tableTools.insertCells.close.label")} onMouseDown={buttons.keep} onClick={buttons.cancel}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <fieldset className="dialog-group" aria-label={t("tableTools.insertCells.title")}>
            {CHOICES.map(([value, label]) => (
              <TableToolsRadio key={value} name="tableInsertCellsShift" value={value} checked={shift === value} label={t(label)} onPick={(picked) => tableToolsSlice.set(scope, { insertShift: picked })} />
            ))}
          </fieldset>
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
