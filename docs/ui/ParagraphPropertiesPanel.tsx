// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { paragraphInspectorHandlers, paragraphInspectorSlice } from "../src/editor_paragraph_inspector";
import { paraPanelStylesSlice } from "../src/paragraph_properties_wiring";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { PropertiesTabStrip } from "./PropertiesTabStrip";
import { StyleAdvancedSection } from "./StyleAdvancedSection";
import { ListAdvancedSection } from "./ListAdvancedSection";
import { borderPress, ParagraphBorderOptions, ParagraphClearAll, ParagraphDirectionSection } from "./ParagraphAdvancedParts";

/** `editor.html` line 4750. */
export function ParagraphPropertiesPanel() {
  const { t } = useT();
  const scope = useScope();
  const styleOptions = useSlice(paraPanelStylesSlice, (s) => s.options);
  const effectiveLinePercent = useSlice(paragraphInspectorSlice, (state) => state.effectiveLinePercent);
  return (
    <aside ref={useElementRef("paragraphPropertiesPanel")} id="paragraphPropertiesPanel" className="side-panel properties-panel paragraph-properties-panel" hidden aria-labelledby="paragraphPropertiesTitle" aria-describedby="paragraphPropertiesDescription">
      <header className="panel-head properties-panel-head">
        <div className="properties-panel-heading">
          <span>
            <strong id="paragraphPropertiesTitle" className="panel-title">
              {t("propertiesTabs.panelTitle")}
            </strong>
            {" "}
            <small ref={useElementRef("paragraphPropertiesContext")} id="paragraphPropertiesContext" />
          </span>
        </div>
        {" "}
        <button id="paragraphPropertiesClose" type="button" className="panel-close" title={t("paragraphPropertiesPanel.close.title")} aria-label={t("paragraphPropertiesPanel.closeParagraphProperties.label")} onClick={() => paragraphInspectorHandlers(scope).close()}>
          <span className="ms" aria-hidden="true">
            close
          </span>
        </button>
      </header>
      <PropertiesTabStrip owner="paragraph" />
      {" "}
      <div className="panel-body properties-panel-body">
        <p id="paragraphPropertiesDescription" className="properties-panel-intro sr-only">
          {t("paragraphPropertiesPanel.adjustAllSelectedParagraphs")}
        </p>
        {" "}
        <div className="properties-panel-grid">
          <fieldset className="dialog-group property-section">
            <legend>
              {t("paragraphPropertiesPanel.styleAmpAlignment")}
            </legend>
            {" "}
            <label className="dialog-field">
              {t("paragraphPropertiesPanel.style")}
              <select ref={useElementRef("paraPanelStyle")} id="paraPanelStyle" className="dialog-select">
                <option value="">
                  {t("paraPanelStyle.style")}
                </option>
                {styleOptions.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {" "}
            <div className="dialog-field">
              <span>
                {t("paragraphPropertiesPanel.alignment")}
              </span>
              {" "}
              <span className="segmented paragraph-align" ref={useElementRef("paraPanelAlign")} id="paraPanelAlign" role="group" aria-label={t("paragraphPropertiesPanel.paragraphAlignment.label")}>
                <button type="button" data-palign="start" aria-pressed="false" aria-label={t("paraPanelAlign.alignLeft.label")}>
                  <span className="ms" aria-hidden="true">
                    format_align_left
                  </span>
                </button>
                {" "}
                <button type="button" data-palign="center" aria-pressed="false" aria-label={t("paraPanelAlign.center.label")}>
                  <span className="ms" aria-hidden="true">
                    format_align_center
                  </span>
                </button>
                {" "}
                <button type="button" data-palign="end" aria-pressed="false" aria-label={t("paraPanelAlign.alignRight.label")}>
                  <span className="ms" aria-hidden="true">
                    format_align_right
                  </span>
                </button>
                {" "}
                <button type="button" data-palign="justify" aria-pressed="false" aria-label={t("paraPanelAlign.justify.label")}>
                  <span className="ms" aria-hidden="true">
                    format_align_justify
                  </span>
                </button>
              </span>
            </div>
          </fieldset>
          {" "}
          <fieldset className="dialog-group property-section">
            <legend>
              {t("paragraphPropertiesPanel.indentation")}
            </legend>
            {" "}
            <div className="dialog-field-grid">
              <label className="dialog-field">
                {t("paragraphPropertiesPanel.left")}
                <span className="number-control">
                  <input ref={useElementRef("indentLeft")} id="indentLeft" type="number" min="0" max="12" step="0.01" inputMode="decimal" />
                  <span>
                    in
                  </span>
                </span>
              </label>
              {" "}
              <label className="dialog-field">
                {t("paragraphPropertiesPanel.right")}
                <span className="number-control">
                  <input ref={useElementRef("indentRight")} id="indentRight" type="number" min="0" max="12" step="0.01" inputMode="decimal" />
                  <span>
                    in
                  </span>
                </span>
              </label>
            </div>
            {" "}
            <div className="dialog-field-grid">
              <label className="dialog-field">
                {t("paragraphPropertiesPanel.special")}
                <select ref={useElementRef("indentSpecial")} id="indentSpecial" className="dialog-select">
                  <option value="">
                    {t("indentSpecial.mixed")}
                  </option>
                  <option value="none">
                    None
                  </option>
                  <option value="first">
                    {t("indentSpecial.firstLine")}
                  </option>
                  <option value="hanging">
                    {t("indentSpecial.hanging")}
                  </option>
                </select>
              </label>
              {" "}
              <label className="dialog-field">
                {t("paragraphPropertiesPanel.by")}
                <span className="number-control">
                  <input ref={useElementRef("indentSpecialBy")} id="indentSpecialBy" type="number" min="0" max="12" step="0.01" inputMode="decimal" defaultValue="0.5" />
                  <span>
                    in
                  </span>
                </span>
              </label>
            </div>
          </fieldset>
          {" "}
          <fieldset className="dialog-group property-section">
            <legend>
              {t("paragraphPropertiesPanel.spacing")}
            </legend>
            {" "}
            <label className="dialog-field">
              {t("paragraphPropertiesPanel.lineSpacing")}
              <select ref={useElementRef("paraLineSpacing")} id="paraLineSpacing" className="dialog-select">
                <option value="">
                  {t("paraLineSpacing.mixedInherited")}
                </option>
                <option value="100">
                  {t("paraLineSpacing.single")}
                </option>
                <option value="115">
                  1.15
                </option>
                <option value="150">
                  1.5
                </option>
                <option value="200">
                  {t("paraLineSpacing.double")}
                </option>
                {effectiveLinePercent !== null ? (
                  <option value={String(effectiveLinePercent)} data-effective="true">
                    {String(Math.round(effectiveLinePercent) / 100)}
                  </option>
                ) : null}
              </select>
            </label>
            {" "}
            <div className="dialog-field-grid">
              <label className="dialog-field">
                {t("paragraphPropertiesPanel.before")}
                <span className="number-control">
                  <input ref={useElementRef("paraSpaceBefore")} id="paraSpaceBefore" type="number" min="0" max="720" step="1" inputMode="numeric" />
                  <span>
                    pt
                  </span>
                </span>
              </label>
              {" "}
              <label className="dialog-field">
                {t("paragraphPropertiesPanel.after")}
                <span className="number-control">
                  <input ref={useElementRef("paraSpaceAfter")} id="paraSpaceAfter" type="number" min="0" max="720" step="1" inputMode="numeric" />
                  <span>
                    pt
                  </span>
                </span>
              </label>
            </div>
          </fieldset>
          {" "}
          <fieldset className="dialog-group property-section">
            <legend>
              {t("paragraphPropertiesPanel.shadingAmpBorders")}
            </legend>
            {" "}
            <div className="property-color-row">
              <label className="shade-pick">
                <input ref={useElementRef("paraShade")} id="paraShade" type="color" defaultValue="#ffe08a" />
                <span>
                  {t("paragraphPropertiesPanel.fill")}
                </span>
              </label>
              {" "}
              <button type="button" ref={useElementRef("paraShadeNone")} id="paraShadeNone" className="chip-btn">
                {t("paragraphPropertiesPanel.noFill")}
              </button>
              {" "}
              <span ref={useElementRef("paraShadeMixed")} id="paraShadeMixed" className="mixed-note" hidden>
                {t("paragraphPropertiesPanel.mixed")}
              </span>
            </div>
            {" "}
            <div className="property-border-row">
              <div className="border-presets" role="group" aria-label={t("paragraphPropertiesPanel.paragraphBorders.label")}>
                <button type="button" className="border-btn" data-border="none" title={t("paragraphPropertiesPanel.noBorder.title")} aria-label={t("paragraphPropertiesPanel.noBorder.label")} aria-pressed="false" {...borderPress(scope, "none")}>
                  <span className="bx" />
                </button>
                {" "}
                <button type="button" className="border-btn" data-border="box" title={t("paragraphPropertiesPanel.allBorders.title")} aria-label={t("paragraphPropertiesPanel.allBorders.label")} aria-pressed="false" {...borderPress(scope, "box")}>
                  <span className="bx" />
                </button>
                {" "}
                <button type="button" className="border-btn" data-border="top" title={t("paragraphPropertiesPanel.topBorder.title")} aria-label={t("paragraphPropertiesPanel.topBorder.label")} aria-pressed="false" {...borderPress(scope, "top")}>
                  <span className="bx" />
                </button>
                {" "}
                <button type="button" className="border-btn" data-border="bottom" title={t("paragraphPropertiesPanel.bottomBorder.title")} aria-label={t("paragraphPropertiesPanel.bottomBorder.label")} aria-pressed="false" {...borderPress(scope, "bottom")}>
                  <span className="bx" />
                </button>
                {" "}
                <button type="button" className="border-btn" data-border="left" title={t("paragraphPropertiesPanel.leftBorder.title")} aria-label={t("paragraphPropertiesPanel.leftBorder.label")} aria-pressed="false" {...borderPress(scope, "left")}>
                  <span className="bx" />
                </button>
                {" "}
                <button type="button" className="border-btn" data-border="right" title={t("paragraphPropertiesPanel.rightBorder.title")} aria-label={t("paragraphPropertiesPanel.rightBorder.label")} aria-pressed="false" {...borderPress(scope, "right")}>
                  <span className="bx" />
                </button>
              </div>
              {" "}
              <ParagraphBorderOptions />
              <span ref={useElementRef("paraBordersMixed")} id="paraBordersMixed" className="mixed-note" hidden>
                {t("paragraphPropertiesPanel.mixed2")}
              </span>
            </div>
          </fieldset>
          {" "}
          <fieldset className="dialog-group property-section">
            <legend>
              {t("paragraphPropertiesPanel.pagination")}
            </legend>
            {" "}
            <label className="dialog-check">
              <input ref={useElementRef("pgKeepNext")} id="pgKeepNext" type="checkbox" />
              <span>
                <strong>
                  {t("paragraphPropertiesPanel.keepNext")}
                </strong>
                <small>
                  {t("paragraphPropertiesPanel.keepParagraphFollowingParagraph")}
                </small>
              </span>
            </label>
            {" "}
            <label className="dialog-check">
              <input ref={useElementRef("pgKeepLines")} id="pgKeepLines" type="checkbox" />
              <span>
                <strong>
                  {t("paragraphPropertiesPanel.keepLinesTogether")}
                </strong>
                <small>
                  {t("paragraphPropertiesPanel.avoidSplittingParagraphAcross")}
                </small>
              </span>
            </label>
            {" "}
            <label className="dialog-check">
              <input ref={useElementRef("pgBreakBefore")} id="pgBreakBefore" type="checkbox" />
              <span>
                <strong>
                  {t("paragraphPropertiesPanel.pageBreakBefore")}
                </strong>
                <small>
                  {t("paragraphPropertiesPanel.startEachSelectedParagraph")}
                </small>
              </span>
            </label>
          </fieldset>
        </div>
        {" "}
        <details className="property-more">
          <summary>
            {t("propertyPanel.moreOptions")}
          </summary>
          {" "}
          <StyleAdvancedSection />
          {" "}
          <ListAdvancedSection />
          {" "}
          <ParagraphDirectionSection />
        </details>
        {" "}
        <ParagraphClearAll />
      </div>
    </aside>
  );
}
