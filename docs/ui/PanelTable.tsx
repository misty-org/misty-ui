// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useRibbonPanel } from "../src/ribbon_tabs_wiring";

import { useT } from "../src/localize";
import { RibbonButton } from "./kit/RibbonControl";
import { controlProps, ribbonFace, runCommand, useControl } from "../src/control_state";
import { usePopoverTrigger } from "../src/popover_manager";
import { useElementRef, useScope } from "../src/scope";
import type { MouseEvent } from "react";

/** `editor.html` line 1280. */
export function PanelTable() {
  const ribbonPanel = useRibbonPanel("table");
  const { t } = useT();
  const scope = useScope();
  const tableCommand = (command: string) => ({
    onMouseDown: (e: MouseEvent<HTMLButtonElement>) => e.preventDefault(),
    onClick: (e: MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      runCommand(command, e.currentTarget, e.nativeEvent, scope);
    },
  });
  const directionTrigger = usePopoverTrigger("tableTextDirection");
  const direction = controlProps(useControl("popover:tableTextDirection:button").state, { title: t("panelTable.textDirection.title") });
  const lookTrigger = usePopoverTrigger("tableLook");
  const look = controlProps(useControl("popover:tableLook:button").state, { title: t("panelTable.styleOptions.title") });
  return (
    <div id="panelTable" className="ribbon-panel table-ribbon" data-panel="table" role="tabpanel" aria-labelledby="tabTable" {...ribbonPanel}>
      <div className="rgroup">
        <div className="rgroup-ctl">
          <RibbonButton control={"table-select:row"} face={'[data-table-select="row"]'} type="button" className="fmt" data-table-select="row" title={t("panelTable.selectCurrentRow.title")} aria-label={t("panelTable.selectCurrentRow.label")} disabled>
            <span className="ms" aria-hidden="true">
              table_rows
            </span>
          </RibbonButton>
          <RibbonButton control={"table-select:column"} face={'[data-table-select="column"]'} type="button" className="fmt" data-table-select="column" title={t("panelTable.selectCurrentColumn.title")} aria-label={t("panelTable.selectCurrentColumn.label")} disabled>
            <span className="ms" aria-hidden="true">
              view_column
            </span>
          </RibbonButton>
          <RibbonButton control={"table-select:table"} face={'[data-table-select="table"]'} type="button" className="fmt" data-table-select="table" title={t("panelTable.selectTable.title")} aria-label={t("panelTable.selectTable.label")} disabled>
            <span className="ms" aria-hidden="true">
              select_all
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelTable.select")}
        </span>
      </div>
      <div className="rgroup">
        <div className="rgroup-ctl">
          <RibbonButton control={"table-action:insert-row-above"} face={'[data-table-action="insert-row-above"]'} type="button" className="fmt" data-table-action="insert-row-above" title={t("panelTable.insertRowAbove.title")} aria-label={t("panelTable.insertRowAbove.label")} disabled>
            <span className="ms" aria-hidden="true">
              add_row_above
            </span>
          </RibbonButton>
          <RibbonButton control={"table-action:insert-row-below"} face={'[data-table-action="insert-row-below"]'} type="button" className="fmt" data-table-action="insert-row-below" title={t("panelTable.insertRowBelow.title")} aria-label={t("panelTable.insertRowBelow.label")} disabled>
            <span className="ms" aria-hidden="true">
              add_row_below
            </span>
          </RibbonButton>
          <RibbonButton control={"table-action:insert-column-left"} face={'[data-table-action="insert-column-left"]'} type="button" className="fmt" data-table-action="insert-column-left" title={t("panelTable.insertColumnLeft.title")} aria-label={t("panelTable.insertColumnLeft.label")} disabled>
            <span className="ms" aria-hidden="true">
              add_column_left
            </span>
          </RibbonButton>
          <RibbonButton control={"table-action:insert-column-right"} face={'[data-table-action="insert-column-right"]'} type="button" className="fmt" data-table-action="insert-column-right" title={t("panelTable.insertColumnRight.title")} aria-label={t("panelTable.insertColumnRight.label")} disabled>
            <span className="ms" aria-hidden="true">
              add_column_right
            </span>
          </RibbonButton>
          <span className="rgroup-mini-divider" aria-hidden="true" />
          <RibbonButton control={"table-action:delete-row"} face={'[data-table-action="delete-row"]'} type="button" className="fmt table-danger" data-table-action="delete-row" title={t("panelTable.deleteCurrentRow.title")} aria-label={t("panelTable.deleteCurrentRow.label")} disabled>
            <span className="ms" aria-hidden="true">
              delete
            </span>
            <span className="table-command-badge" aria-hidden="true">
              R
            </span>
          </RibbonButton>
          <RibbonButton control={"table-action:delete-column"} face={'[data-table-action="delete-column"]'} type="button" className="fmt table-danger" data-table-action="delete-column" title={t("panelTable.deleteCurrentColumn.title")} aria-label={t("panelTable.deleteCurrentColumn.label")} disabled>
            <span className="ms" aria-hidden="true">
              delete
            </span>
            <span className="table-command-badge" aria-hidden="true">
              C
            </span>
          </RibbonButton>
          <RibbonButton control={"table-action:delete-table"} face={'[data-table-action="delete-table"]'} type="button" className="fmt table-danger" data-table-action="delete-table" title={t("panelTable.deleteTable.title")} aria-label={t("panelTable.deleteTable.label")} disabled>
            <span className="ms" aria-hidden="true">
              delete
            </span>
            <span className="table-command-badge" aria-hidden="true">
              T
            </span>
          </RibbonButton>
          <span className="rgroup-mini-divider" aria-hidden="true" />
          <RibbonButton control={"table-distribute:rows"} face={'[data-table-distribute="rows"]'} type="button" className="fmt" data-table-distribute="rows" title={t("panelTable.distributeRowsEvenly.title")} aria-label={t("panelTable.distributeRowsEvenly.label")} disabled>
            <span className="ms" aria-hidden="true">
              height
            </span>
          </RibbonButton>
          <RibbonButton control={"table-distribute:columns"} face={'[data-table-distribute="columns"]'} type="button" className="fmt" data-table-distribute="columns" title={t("panelTable.distributeColumnsEvenly.title")} aria-label={t("panelTable.distributeColumnsEvenly.label")} disabled>
            <span className="ms" aria-hidden="true">
              view_week
            </span>
          </RibbonButton>
          <RibbonButton control={"table-sort:ascending"} face={'[data-table-sort="ascending"]'} type="button" className="fmt" data-table-sort="ascending" title={t("panelTable.sortRowsAscending.title")} aria-label={t("panelTable.sortRowsAscending.label")} disabled>
            <span className="ms" aria-hidden="true">
              arrow_upward
            </span>
          </RibbonButton>
          <RibbonButton control={"table-sort:descending"} face={'[data-table-sort="descending"]'} type="button" className="fmt" data-table-sort="descending" title={t("panelTable.sortRowsDescending.title")} aria-label={t("panelTable.sortRowsDescending.label")} disabled>
            <span className="ms" aria-hidden="true">
              arrow_downward
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelTable.rowsAmpColumns")}
        </span>
      </div>
      <div className="rgroup">
        <div className="rgroup-ctl">
          <RibbonButton type="button" className="fmt" id="mergeCellsBtn" title={t("panelTable.mergeSelectedCells.title")} aria-label={t("panelTable.mergeSelectedCells.label")} disabled>
            <span className="ms" aria-hidden="true">
              cell_merge
            </span>
          </RibbonButton>
          <RibbonButton type="button" className="fmt" id="splitCellBtn" title={t("panelTable.splitCell.title")} aria-label={t("panelTable.splitCell.label")} disabled>
            <span className="ms" aria-hidden="true">
              splitscreen
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelTable.merge")}
        </span>
      </div>
      <div className="rgroup">
        <div className="rgroup-ctl">
          <RibbonButton type="button" className="fmt" id="tableDrawBtn" title={t("panelTable.drawTable.title")} aria-label={t("panelTable.drawTable.label")} aria-pressed="false" disabled>
            <span className="ms" aria-hidden="true">
              draw
            </span>
          </RibbonButton>
          <RibbonButton type="button" className="fmt" id="tableSplitBtn" {...tableCommand("table.splitTable")} title={t("panelTable.splitTable.title")} aria-label={t("panelTable.splitTable.label")} disabled>
            <span className="ms" aria-hidden="true">
              horizontal_split
            </span>
          </RibbonButton>
          <RibbonButton type="button" className="fmt" id="tableInsertCellsBtn" {...tableCommand("table.insertCells")} title={t("panelTable.insertCells.title")} aria-label={t("panelTable.insertCells.label")} aria-haspopup="dialog" aria-controls="tableInsertCellsDialog" disabled>
            <span className="ms" aria-hidden="true">
              add_box
            </span>
          </RibbonButton>
          <RibbonButton type="button" className="fmt table-danger" id="tableDeleteCellsBtn" {...tableCommand("table.deleteCells")} title={t("panelTable.deleteCells.title")} aria-label={t("panelTable.deleteCells.label")} aria-haspopup="dialog" aria-controls="tableDeleteCellsDialog" disabled>
            <span className="ms" aria-hidden="true">
              indeterminate_check_box
            </span>
          </RibbonButton>
          <RibbonButton type="button" className="fmt" id="tableToTextBtn" {...tableCommand("table.convertToText")} title={t("panelTable.convertToText.title")} aria-label={t("panelTable.convertToText.label")} aria-haspopup="dialog" aria-controls="tableToTextDialog" disabled>
            <span className="ms" aria-hidden="true">
              notes
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelTable.tools")}
        </span>
      </div>
      <div className="rgroup">
        <div className="rgroup-ctl">
          <RibbonButton id="tableBtn" type="button" className="fmt" title={t("panelTable.cellShadingAlignmentBorders.title")} aria-label={t("panelTable.cellBorderFormatting.label")} aria-haspopup="dialog" aria-expanded="false" disabled>
            <span className="ms" aria-hidden="true">
              format_color_fill
            </span>
          </RibbonButton>
          <RibbonButton id="tableBordersBtn" type="button" className="fmt" title={t("panelTable.bordersShading.title")} aria-label={t("panelTable.bordersShading.label")} aria-haspopup="dialog" aria-controls="tableBordersDialog" disabled>
            <span className="ms" aria-hidden="true">
              border_all
            </span>
          </RibbonButton>
          <button id="tableTextDirectionBtn" type="button" className="fmt" aria-label={t("panelTable.textDirection.label")} aria-haspopup="menu" aria-controls="tableTextDirectionMenu" {...ribbonFace("#tableTextDirectionBtn")} {...directionTrigger} title={direction.title} disabled={direction.disabled ?? true}>
            <span className="ms" aria-hidden="true">
              text_rotate_vertical
            </span>
          </button>
        </div>
        <span className="rgroup-label">
          {t("panelTable.cellFormat")}
        </span>
      </div>
      <div className="rgroup">
        <div className="rgroup-ctl">
          <RibbonButton id="tablePropertiesBtn" type="button" className="fmt" title={t("panelTable.tableProperties.title")} aria-label={t("panelTable.tableProperties.label")} aria-controls="tablePropertiesPanel" aria-expanded="false" disabled>
            <span className="ms" aria-hidden="true">
              tune
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelTable.properties")}
        </span>
      </div>
      <div className="rgroup">
        <div className="rgroup-ctl">
          <RibbonButton id="tableStyleBtn" type="button" className="fmt" title={t("panelTable.chooseTableStyle.title")} aria-label={t("panelTable.chooseTableStyle.label")} aria-haspopup="menu" aria-expanded="false" disabled>
            <span className="ms" aria-hidden="true">
              palette
            </span>
          </RibbonButton>
          <button id="tableLookBtn" type="button" className="fmt" aria-label={t("panelTable.styleOptions.label")} aria-haspopup="menu" aria-controls="tableLookMenu" {...ribbonFace("#tableLookBtn")} {...lookTrigger} title={look.title} disabled={look.disabled ?? true}>
            <span className="ms" aria-hidden="true">
              checklist
            </span>
          </button>
        </div>
        <span className="rgroup-label">
          {t("panelTable.style")}
        </span>
      </div>
      <div className="rgroup table-context-group" aria-live="polite">
        <span ref={useElementRef("tableContext")} id="tableContext" className="rgroup-hint" />
      </div>
    </div>
  );
}
