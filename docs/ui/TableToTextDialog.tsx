// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { tableToolsSlice } from "../src/table_tools";
import { TableToolsRadio, useTableDialogButtons } from "./TableCellsChoice";

const KEY = "tableToText";

const SEPARATORS = [
  ["paragraph", "tableTools.separator.paragraphMarks"],
  ["tab", "tableTools.separator.tab"],
  ["comma", "tableTools.separator.comma"],
  ["semicolon", "tableTools.separator.semicolon"],
  ["other", "tableTools.separator.custom"],
] as const;

/** `editor.html` line 3106: Convert table to text, from `tableToolsSlice` (`table_tools.ts`). */
export function TableToTextDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay(KEY);
  const separator = useSlice(tableToolsSlice, (state) => state.tableSeparator);
  const other = useSlice(tableToolsSlice, (state) => state.tableOther);
  const nested = useSlice(tableToolsSlice, (state) => state.tableNested);
  const otherRef = useElementRef<HTMLInputElement>("tableToTextOther");
  const buttons = useTableDialogButtons(KEY);
  return (
    <div id="tableToTextDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="tableToTextTitle" aria-describedby="tableToTextDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="tableToTextTitle">{t("tableTools.tableToText.title")}</h2>
              <p id="tableToTextDescription">{t("tableTools.tableToText.descriptionShort")}</p>
            </div>
          </div>
          <button id="tableToTextClose" type="button" className="dialog-close" data-dialog-cancel="" title={t("watermarkDialog.close.title")} aria-label={t("tableTools.tableToText.close.label")} onMouseDown={buttons.keep} onClick={buttons.cancel}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <fieldset className="dialog-group">
            <legend>{t("tableTools.tableToText.separator")}</legend>
            {SEPARATORS.map(([value, label]) => (
              <TableToolsRadio key={value} name="tableToTextSeparator" value={value} checked={separator === value} label={t(label)} onPick={(picked) => tableToolsSlice.set(scope, { tableSeparator: picked })} />
            ))}
            <label className="dialog-field">
              {t("tableTools.separator.otherCharacter")}
              <input ref={otherRef} id="tableToTextOther" type="text" maxLength={2} autoComplete="off" value={other} onChange={(e) => tableToolsSlice.set(scope, { tableOther: e.currentTarget.value })} />
            </label>
          </fieldset>
          <label className="dialog-check">
            <input id="tableToTextNested" type="checkbox" checked={nested} onChange={(e) => tableToolsSlice.set(scope, { tableNested: e.currentTarget.checked })} />
            <span>{t("tableTools.tableToText.nested")}</span>
          </label>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button type="button" className="dialog-button" data-dialog-cancel="" onMouseDown={buttons.keep} onClick={buttons.cancel}>
              {t("watermarkDialog.cancel")}
            </button>
            <button type="button" className="dialog-button dialog-button-primary" data-dialog-apply="" onMouseDown={buttons.keep} onClick={buttons.apply}>
              {t("tableTools.convert.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
