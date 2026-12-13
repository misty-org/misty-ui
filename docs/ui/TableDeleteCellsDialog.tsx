// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useScope, useSlice } from "../src/scope";
import { tableToolsSlice } from "../src/table_tools";
import { TableToolsRadio, useTableDialogButtons } from "./TableCellsChoice";

const KEY = "tableDeleteCells";

const CHOICES = [
  ["left", "tableTools.shift.left"],
  ["up", "tableTools.shift.up"],
  ["row", "tableTools.shift.deleteRow"],
  ["column", "tableTools.shift.deleteColumn"],
] as const;

/** `editor.html` line 3166: Delete cells, from `tableToolsSlice` (`table_tools.ts`). */
export function TableDeleteCellsDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay(KEY);
  const buttons = useTableDialogButtons(KEY);
  const shift = useSlice(tableToolsSlice, (state) => state.deleteShift);
  return (
    <div id="tableDeleteCellsDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="tableDeleteCellsTitle" aria-describedby="tableDeleteCellsDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="tableDeleteCellsTitle">{t("tableTools.deleteCells.title")}</h2>
              <p id="tableDeleteCellsDescription">{t("tableTools.deleteCells.description")}</p>
            </div>
          </div>
          <button id="tableDeleteCellsClose" type="button" className="dialog-close" data-dialog-cancel="" title={t("watermarkDialog.close.title")} aria-label={t("tableTools.deleteCells.close.label")} onMouseDown={buttons.keep} onClick={buttons.cancel}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <fieldset className="dialog-group" aria-label={t("tableTools.deleteCells.title")}>
            {CHOICES.map(([value, label]) => (
              <TableToolsRadio key={value} name="tableDeleteCellsShift" value={value} checked={shift === value} label={t(label)} onPick={(picked) => tableToolsSlice.set(scope, { deleteShift: picked })} />
            ))}
          </fieldset>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button type="button" className="dialog-button" data-dialog-cancel="" onMouseDown={buttons.keep} onClick={buttons.cancel}>
              {t("watermarkDialog.cancel")}
            </button>
            <button type="button" className="dialog-button dialog-button-primary" data-dialog-apply="" onMouseDown={buttons.keep} onClick={buttons.apply}>
              {t("tableTools.deleteCells.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
