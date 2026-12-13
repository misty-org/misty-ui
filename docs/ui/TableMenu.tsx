// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";
import { BORDER_WEIGHTS_EIGHTH_POINTS, DEFAULT_BORDER_WEIGHT_EIGHTH_POINTS, borderWeightLabel } from "../src/table_cell_chrome";

/** `editor.html` line 2544: the cell format popover, wired by `table_cell_chrome.ts`'s `bindCellFormatMenu`, which `editor_table_format.ts` hands its parts by id. */
export function TableMenu() {
  const { t } = useT();
  return (
    <div ref={useElementRef("tableMenu")} id="tableMenu" className="context-menu spacing-menu table-format-menu" hidden role="dialog" aria-label={t("ui.cellBorderFormatting.label")}>
      <div className="menu-heading">
        {t("tableMenu.cellShading")}
      </div>
      <div className="menu-row shade-row">
        <label className="shade-pick">
          <input ref={useElementRef("cellShade")} id="cellShade" type="color" defaultValue="#ffe08a" />
          <span>
            {t("tableMenu.fill")}
          </span>
        </label>
        <button type="button" ref={useElementRef("cellShadeNone")} id="cellShadeNone" className="chip-btn">
          None
        </button>
      </div>
      <div className="menu-divider" />
      <div className="menu-heading">
        {t("tableMenu.verticalAlign")}
      </div>
      <div className="menu-row">
        <div className="segmented" ref={useElementRef("cellVAlign")} id="cellVAlign" role="radiogroup" aria-label={t("tableMenu.cellVerticalAlignment.label")}>
          <button type="button" data-valign="top">
            {t("cellVAlign.top")}
          </button>
          <button type="button" data-valign="center">
            {t("cellVAlign.middle")}
          </button>
          <button type="button" data-valign="bottom">
            {t("cellVAlign.bottom")}
          </button>
        </div>
      </div>
      <div className="menu-divider" />
      <div className="menu-heading">
        {t("tableMenu.cellBorders")}
      </div>
      <div className="menu-row">
        <label className="menu-label" htmlFor="borderStyle">
          {t("tableMenu.lineStyle")}
        </label>
        <select ref={useElementRef("borderStyle")} id="borderStyle" className="menu-select" aria-label={t("tableMenu.borderLineStyle.label")}>
          <option value="single">
            {t("borderStyle.single")}
          </option>
          <option value="double">
            {t("borderStyle.double")}
          </option>
          <option value="dotted">
            {t("borderStyle.dotted")}
          </option>
          <option value="dashed">
            {t("borderStyle.dashed")}
          </option>
          <option value="dotDash">
            {t("borderStyle.dotDash")}
          </option>
          <option value="dotDotDash">
            {t("borderStyle.dotDotDash")}
          </option>
        </select>
      </div>
      <div className="menu-row">
        <label className="menu-label" htmlFor="borderWeight">
          {t("tableMenu.lineWeight")}
        </label>
        <select ref={useElementRef("borderWeight")} id="borderWeight" className="menu-select" aria-label={t("tableMenu.borderLineWeight.label")} defaultValue={String(DEFAULT_BORDER_WEIGHT_EIGHTH_POINTS)}>
          {BORDER_WEIGHTS_EIGHTH_POINTS.map((eighths) => (
            <option key={eighths} value={String(eighths)}>
              {borderWeightLabel(eighths)}
            </option>
          ))}
        </select>
      </div>
      <div className="menu-row border-row">
        <div className="border-presets" role="group" aria-label={t("tableMenu.cellBorders.label")}>
          <button type="button" className="border-btn" data-cellborder="none" title={t("tableMenu.noBorder.title")} aria-pressed="false">
            <span className="bx" />
          </button>
          <button type="button" className="border-btn" data-cellborder="box" title={t("tableMenu.allBorders.title")} aria-pressed="false">
            <span className="bx" />
          </button>
          <button type="button" className="border-btn" data-cellborder="top" title={t("tableMenu.topBorder.title")} aria-pressed="false">
            <span className="bx" />
          </button>
          <button type="button" className="border-btn" data-cellborder="bottom" title={t("tableMenu.bottomBorder.title")} aria-pressed="false">
            <span className="bx" />
          </button>
          <button type="button" className="border-btn" data-cellborder="left" title={t("tableMenu.leftBorder.title")} aria-pressed="false">
            <span className="bx" />
          </button>
          <button type="button" className="border-btn" data-cellborder="right" title={t("tableMenu.rightBorder.title")} aria-pressed="false">
            <span className="bx" />
          </button>
        </div>
        <label className="border-color" title={t("tableMenu.borderColor.title")}>
          <input ref={useElementRef("cellBorderColor")} id="cellBorderColor" type="color" defaultValue="#000000" aria-label={t("tableMenu.cellBorderColor.label")} />
        </label>
      </div>
      <div className="menu-divider" />
      <div className="menu-heading">
        {t("tableMenu.tableBorders")}
      </div>
      <div className="menu-row">
        <div className="chip-row" role="group" aria-label={t("tableMenu.tableBorders.label")}>
          <button type="button" className="chip-btn" data-tableborder="none">
            None
          </button>
          <button type="button" className="chip-btn" data-tableborder="box">
            {t("tableMenu.box")}
          </button>
          <button type="button" className="chip-btn" data-tableborder="all">
            {t("tableMenu.all")}
          </button>
        </div>
        <label className="border-color" title={t("tableMenu.tableBorderColor.title")}>
          <input ref={useElementRef("tableBorderColor")} id="tableBorderColor" type="color" defaultValue="#000000" aria-label={t("tableMenu.tableBorderColor.label")} />
        </label>
      </div>
    </div>
  );
}
