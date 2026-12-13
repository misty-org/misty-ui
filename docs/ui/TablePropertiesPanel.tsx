// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useEffect, type ChangeEvent, type KeyboardEvent, type MouseEvent } from "react";
import { useT } from "../src/localize";
import { TableWrapControls } from "./TableWrapControls";
import { PropertiesTabStrip } from "./PropertiesTabStrip";
import { radioIndex } from "../src/radio_group";
import { elementOf, useElementRef, useScope, useSlice } from "../src/scope";
import { TABLE_ALIGNMENTS, tableAlignmentStop, tablePropertiesLocal, tablePropertiesSlice } from "../src/table_properties_wiring";
import { TableLookBox } from "./TableLookBox";

type TablePropertiesState = ReturnType<typeof tablePropertiesSlice.get>;

const ALIGNMENT_LABELS: Readonly<Record<string, string>> = {
  left: "tableAlign.left",
  center: "tableAlign.center",
  right: "tableAlign.right",
};

interface AlignOptionProps {
  value: string;
  checked: boolean;
  stop: boolean;
  label: string;
}

function AlignOption({ value, checked, stop, label }: AlignOptionProps) {
  const scope = useScope();
  const ref = useElementRef<HTMLButtonElement>(`tableAlign:${value}`);
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    // Matching `onButton`: a segmented control must not take the caret's
    // selection away from the document the way a plain button press would.
    e.preventDefault();
    tablePropertiesLocal(scope).selectAlignment?.(value, false);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const next = radioIndex(e.key, TABLE_ALIGNMENTS.indexOf(value as (typeof TABLE_ALIGNMENTS)[number]), TABLE_ALIGNMENTS.length);
    if (next === null) return;
    // In a radio group the arrows both move focus and change the selection, so
    // arrowing to an option chooses it — no second keypress, which is what
    // makes the group operable at all.
    e.preventDefault();
    tablePropertiesLocal(scope).selectAlignment?.(TABLE_ALIGNMENTS[next], true);
  };
  return (
    <button ref={ref} type="button" data-talign={value} role="radio" aria-checked={checked} tabIndex={stop ? 0 : -1} onMouseDown={(e) => e.preventDefault()} onClick={onClick} onKeyDown={onKeyDown}>
      {label}
    </button>
  );
}

/** `editor.html` line 4900: the Table properties panel, from `tablePropertiesSlice` (`table_properties_wiring.ts`).
 *  Its `hidden` is the dock's and `createTableProps`'s, written on the element. The text wrapping group and
 *  Positioning are `table_position_dialog.ts`'s, the style options `table_tools.ts`'s, written by them. */
export function TablePropertiesPanel() {
  const { t } = useT();
  const scope = useScope();
  const state = useSlice(tablePropertiesSlice, (s) => s);
  const set = (patch: Partial<TablePropertiesState>) => tablePropertiesSlice.set(scope, patch);
  const text = (key: "caption" | "description" | "width" | "indent" | "rowHeight" | "columnWidth" | "cellMargin" | "cellSpacing" | "formula") =>
    (e: ChangeEvent<HTMLInputElement>) => {
      const patch: Partial<TablePropertiesState> = {};
      patch[key] = e.currentTarget.value;
      set(patch);
    };
  const automatic = state.rowHeightRule === "auto";
  const stop = tableAlignmentStop(state.alignment);

  useEffect(() => {
    const panel = elementOf(scope, "tablePropertiesPanel");
    if (!panel) return;
    const onChange = (event: Event) => tablePropertiesLocal(scope).change?.(event.target);
    panel.addEventListener("change", onChange);
    return () => panel.removeEventListener("change", onChange);
  }, [scope]);

  return (
    <aside ref={useElementRef("tablePropertiesPanel")} id="tablePropertiesPanel" className="side-panel table-properties-panel" hidden aria-labelledby="tablePropertiesTitle" aria-describedby="tablePropertiesDescription">
      <header className="panel-head table-properties-head">
        <div className="table-panel-heading">
          <span>
            <strong id="tablePropertiesTitle" className="panel-title">
              {t("propertiesTabs.panelTitle")}
            </strong>
            {" "}
            <small ref={useElementRef("tablePropertiesContext")} id="tablePropertiesContext">{state.context}</small>
          </span>
        </div>
        {" "}
        <button id="tablePropertiesClose" type="button" className="panel-close" title={t("tablePropertiesPanel.close.title")} aria-label={t("tablePropertiesPanel.closeTableProperties.label")} onClick={() => tablePropertiesLocal(scope).close?.()}>
          <span className="ms" aria-hidden="true">
            close
          </span>
        </button>
      </header>
      <PropertiesTabStrip owner="table" />
      {" "}
      <div className="panel-body table-properties-body">
        <p id="tablePropertiesDescription" className="table-properties-intro sr-only">
          {t("tablePropertiesPanel.adjustCurrentTableRow")}
        </p>
        {" "}
        <div className="table-properties-grid">
          <fieldset className="dialog-group table-property-section">
            <legend>{t("tablePropertiesPanel.table")}</legend>
            {" "}
            <label className="dialog-field">
              {t("tablePropertiesPanel.caption")}
              <input ref={useElementRef<HTMLInputElement>("tableCaption")} id="tableCaption" type="text" maxLength={255} placeholder={t("tablePropertiesPanel.optionalTableCaption.placeholder")} value={state.caption} onChange={text("caption")} />
            </label>
            {" "}
            <label className="dialog-field">
              {t("tablePropertiesPanel.description")}
              <input ref={useElementRef<HTMLInputElement>("tableDescription")} id="tableDescription" type="text" maxLength={255} placeholder={t("tablePropertiesPanel.accessibilityDescription.placeholder")} value={state.description} onChange={text("description")} />
            </label>
            {" "}
            <div className="dialog-field">
              <span>{t("tablePropertiesPanel.alignment")}</span>
              {" "}
              <span ref={useElementRef("tableAlign")} className="segmented" id="tableAlign" role="radiogroup" aria-label={t("tablePropertiesPanel.tableAlignment.label")}>
                {TABLE_ALIGNMENTS.map((value, at) => (
                  <AlignOptionWithGap key={value} gap={at > 0} value={value} checked={state.alignment === value} stop={stop === value} label={t(ALIGNMENT_LABELS[value])} />
                ))}
              </span>
            </div>
            {" "}
            <div className="dialog-field-grid">
              <label className="dialog-field">
                {t("tablePropertiesPanel.preferredWidth")}
                <span className="number-control">
                  <input ref={useElementRef<HTMLInputElement>("tableWidth")} id="tableWidth" type="number" min="0" max="22" step="0.01" inputMode="decimal" value={state.width} onChange={text("width")} />
                  <span>in</span>
                </span>
              </label>
              {" "}
              <label className="dialog-field">
                {t("tablePropertiesPanel.indentFromLeft")}
                <span className="number-control">
                  <input ref={useElementRef<HTMLInputElement>("tableIndent")} id="tableIndent" type="number" min="-22" max="22" step="0.01" inputMode="decimal" value={state.indent} onChange={text("indent")} />
                  <span>in</span>
                </span>
              </label>
            </div>
            {" "}
            <label className="dialog-check">
              <input ref={useElementRef<HTMLInputElement>("tableFixedLayout")} id="tableFixedLayout" type="checkbox" checked={state.fixedLayout} onChange={(e) => set({ fixedLayout: e.currentTarget.checked })} />
              <span>
                <strong>{t("tablePropertiesPanel.fixedColumnWidths")}</strong>
                <small>{t("tablePropertiesPanel.turnOffAutofitStyle")}</small>
              </span>
            </label>
          </fieldset>
          {" "}
          <fieldset className="dialog-group table-property-section">
            <legend>{t("tablePropertiesPanel.textWrapping")}</legend>
            {" "}
            <TableWrapControls />
          </fieldset>
          {" "}
          <fieldset className="dialog-group table-property-section">
            <legend>{t("panelTable.styleOptions.label")}</legend>
            {" "}
            <label className="dialog-check">
              <TableLookBox option="headerRow" />
              <span>{t("tableTools.look.headerRow")}</span>
            </label>
            {" "}
            <label className="dialog-check">
              <TableLookBox option="firstColumn" />
              <span>{t("tableTools.look.firstColumn")}</span>
            </label>
            {" "}
            <label className="dialog-check">
              <TableLookBox option="totalRow" />
              <span>{t("tableTools.look.totalRow")}</span>
            </label>
            {" "}
            <label className="dialog-check">
              <TableLookBox option="lastColumn" />
              <span>{t("tableTools.look.lastColumn")}</span>
            </label>
            {" "}
            <label className="dialog-check">
              <TableLookBox option="bandedRows" />
              <span>{t("tableTools.look.bandedRows")}</span>
            </label>
            {" "}
            <label className="dialog-check">
              <TableLookBox option="bandedColumns" />
              <span>{t("tableTools.look.bandedColumns")}</span>
            </label>
          </fieldset>
          {" "}
          <fieldset className="dialog-group table-property-section">
            <legend>{t("tablePropertiesPanel.currentRow")}</legend>
            {" "}
            <label className="dialog-check">
              <input ref={useElementRef<HTMLInputElement>("tableHeaderRow")} id="tableHeaderRow" type="checkbox" checked={state.headerRow} onChange={(e) => set({ headerRow: e.currentTarget.checked })} />
              <span>
                <strong>{t("tablePropertiesPanel.repeatAsHeaderRow")}</strong>
                <small>{t("tablePropertiesPanel.repeatRowWhenTable")}</small>
              </span>
            </label>
            {" "}
            <div className="dialog-field-grid">
              <label className="dialog-field">
                {t("tablePropertiesPanel.height")}
                <span className="number-control">
                  <input ref={useElementRef<HTMLInputElement>("tableRowHeight")} id="tableRowHeight" type="number" min="0" max="22" step="0.01" inputMode="decimal" disabled={automatic} required={!automatic} value={state.rowHeight} onChange={text("rowHeight")} />
                  <span>in</span>
                </span>
              </label>
              {" "}
              <label className="dialog-field">
                {t("tablePropertiesPanel.heightRule")}
                <select ref={useElementRef<HTMLSelectElement>("tableRowHeightRule")} id="tableRowHeightRule" className="dialog-select" value={state.rowHeightRule} onChange={(e) => set({ rowHeightRule: e.currentTarget.value })}>
                  <option value="auto">Auto</option>
                  <option value="atLeast">{t("tableRowHeightRule.atLeast")}</option>
                  <option value="exact">{t("tableRowHeightRule.exact")}</option>
                </select>
              </label>
            </div>
          </fieldset>
          {" "}
          <fieldset className="dialog-group table-property-section">
            <legend>{t("tablePropertiesPanel.currentColumn")}</legend>
            {" "}
            <label className="dialog-field">
              {t("tablePropertiesPanel.preferredWidth2")}
              <span className="number-control">
                <input ref={useElementRef<HTMLInputElement>("tableColumnWidth")} id="tableColumnWidth" type="number" min="0.01" max="22" step="0.01" inputMode="decimal" value={state.columnWidth} onChange={text("columnWidth")} />
                <span>in</span>
              </span>
            </label>
            {" "}
            <p ref={useElementRef("tableColumnWidthNote")} id="tableColumnWidthNote" className="dialog-field-note">
              {state.columnWidthNote ?? t("tablePropertiesPanel.availableRegularUnmergedTables")}
            </p>
          </fieldset>
          {" "}
          <fieldset className="dialog-group table-property-section">
            <legend>{t("tablePropertiesPanel.defaultCellSpacing")}</legend>
            {" "}
            <div className="dialog-field-grid">
              <label className="dialog-field">
                {t("tablePropertiesPanel.cellMargin")}
                <span className="number-control">
                  <input ref={useElementRef<HTMLInputElement>("tableCellMargin")} id="tableCellMargin" type="number" min="0" max="2" step="0.01" inputMode="decimal" value={state.cellMargin} onChange={text("cellMargin")} />
                  <span>in</span>
                </span>
              </label>
              {" "}
              <label className="dialog-field">
                {t("tablePropertiesPanel.betweenCells")}
                <span className="number-control">
                  <input ref={useElementRef<HTMLInputElement>("tableCellSpacing")} id="tableCellSpacing" type="number" min="0" max="2" step="0.01" inputMode="decimal" value={state.cellSpacing} onChange={text("cellSpacing")} />
                  <span>in</span>
                </span>
              </label>
            </div>
          </fieldset>
          {" "}
          <fieldset className="dialog-group table-property-section">
            <legend>{t("tablePropertiesPanel.formulaResult")}</legend>
            {" "}
            <label className="dialog-field">
              {t("tablePropertiesPanel.formula")}
              <input ref={useElementRef<HTMLInputElement>("tableFormula")} id="tableFormula" type="text" placeholder={t("tablePropertiesPanel.sumAbove.placeholder")} value={state.formula} onChange={text("formula")} />
            </label>
            {" "}
            <button ref={useElementRef<HTMLButtonElement>("tableFormulaApply")} id="tableFormulaApply" type="button" className="dialog-button dialog-button-primary" onClick={() => tablePropertiesLocal(scope).applyFormula?.()}>
              {t("tablePropertiesPanel.calculateFormula")}
            </button>
            {" "}
            <p className="dialog-field-note">{t("tablePropertiesPanel.supportsSumAverageMin")}</p>
          </fieldset>
        </div>
      </div>
    </aside>
  );
}

function AlignOptionWithGap({ gap, ...props }: AlignOptionProps & { gap: boolean }) {
  return (
    <>
      {gap ? " " : null}
      <AlignOption {...props} />
    </>
  );
}
