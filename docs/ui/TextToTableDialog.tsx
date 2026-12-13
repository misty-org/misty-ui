// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useRef } from "react";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { tableSeparatorChanged, tableToolsSlice } from "../src/table_tools";
import { TableToolsRadio, useTableDialogButtons } from "./TableCellsChoice";

const KEY = "textToTable";

const AUTOFIT = [
  ["fixed", "tableTools.autofit.fixed"],
  ["contents", "tableTools.autofit.contents"],
  ["window", "tableTools.autofit.window"],
] as const;

const SEPARATORS = [
  ["paragraph", "tableTools.separator.paragraph"],
  ["tab", "tableTools.separator.tab"],
  ["comma", "tableTools.separator.comma"],
  ["semicolon", "tableTools.separator.semicolon"],
  ["other", "tableTools.separator.custom"],
] as const;

/** `editor.html` line 3068: Convert text to table, from `tableToolsSlice` (`table_tools.ts`). */
export function TextToTableDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay(KEY);
  const columns = useSlice(tableToolsSlice, (state) => state.textColumns);
  const autofit = useSlice(tableToolsSlice, (state) => state.textAutofit);
  const separator = useSlice(tableToolsSlice, (state) => state.textSeparator);
  const other = useSlice(tableToolsSlice, (state) => state.textOther);
  const columnsRef = useElementRef<HTMLInputElement>("textToTableColumns");
  const otherRef = useElementRef<HTMLInputElement>("textToTableOther");
  const otherAtFocus = useRef("");
  const buttons = useTableDialogButtons(KEY);
  return (
    <div id="textToTableDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="textToTableTitle" aria-describedby="textToTableDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="textToTableTitle">{t("tableTools.textToTable.title")}</h2>
              <p id="textToTableDescription">{t("tableTools.textToTable.descriptionShort")}</p>
            </div>
          </div>
          <button id="textToTableClose" type="button" className="dialog-close" data-dialog-cancel="" title={t("watermarkDialog.close.title")} aria-label={t("tableTools.textToTable.close.label")} onMouseDown={buttons.keep} onClick={buttons.cancel}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <label className="dialog-field">
            {t("tableTools.textToTable.columns")}
            <input ref={columnsRef} id="textToTableColumns" type="number" min="1" max="63" step="1" value={columns} inputMode="numeric" onChange={(e) => tableToolsSlice.set(scope, { textColumns: e.currentTarget.value })} />
          </label>
          <fieldset className="dialog-group">
            <legend>{t("tableTools.textToTable.autofit")}</legend>
            {AUTOFIT.map(([value, label]) => (
              <TableToolsRadio key={value} name="textToTableAutofit" value={value} checked={autofit === value} label={t(label)} onPick={(picked) => tableToolsSlice.set(scope, { textAutofit: picked })} />
            ))}
          </fieldset>
          <fieldset className="dialog-group">
            <legend>{t("tableTools.textToTable.separator")}</legend>
            {SEPARATORS.map(([value, label]) => (
              <TableToolsRadio
                key={value}
                name="textToTableSeparator"
                value={value}
                checked={separator === value}
                label={t(label)}
                onPick={(picked) => {
                  tableToolsSlice.set(scope, { textSeparator: picked });
                  tableSeparatorChanged(scope);
                }}
              />
            ))}
            <label className="dialog-field">
              {t("tableTools.separator.otherCharacter")}
              <input
                ref={otherRef}
                id="textToTableOther"
                type="text"
                maxLength={2}
                autoComplete="off"
                value={other}
                onFocus={(e) => (otherAtFocus.current = e.currentTarget.value)}
                onChange={(e) => tableToolsSlice.set(scope, { textOther: e.currentTarget.value })}
                onBlur={(e) => {
                  if (e.currentTarget.value !== otherAtFocus.current) tableSeparatorChanged(scope);
                }}
              />
            </label>
          </fieldset>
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
