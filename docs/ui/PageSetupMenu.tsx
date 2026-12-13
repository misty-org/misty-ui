// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from "react";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { radioIndex } from "../src/radio_group";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { pageSetupHooks, pageSetupSlice, type OwnDistance } from "../src/page_setup";

const ORIENTATIONS = [
  { value: "portrait", icon: "crop_portrait", label: "pageSetupMenu.portrait" },
  { value: "landscape", icon: "crop_landscape", label: "pageSetupMenu.landscape" },
] as const;

/** One distance field `page_presets.ts` or `page_columns.ts` writes as well: its value stays on the element, its
 *  step, bounds and suffix are the measurement preference's (`applyToField`). */
function SharedDistance({ id, min, max, onInput }: { id: string; min: string; max: string; onInput?: () => void }) {
  const ref = useElementRef<HTMLInputElement>(id);
  return (
    <span className="number-control">
      <input ref={ref} id={id} type="number" data-measure-min-twip={min} data-measure-max-twip={max} inputMode="decimal" onChange={onInput} />
      <span data-measure-suffix="">in</span>
    </span>
  );
}

/** One distance field only `page_setup.ts` writes, from `pageSetupSlice.distances`. */
function OwnDistanceField({ id: name, max }: { id: OwnDistance; max: string }) {
  const scope = useScope();
  const ref = useElementRef<HTMLInputElement>(name);
  const value = useSlice(pageSetupSlice, (s) => s.distances[name]);
  return (
    <span className="number-control">
      <input ref={ref} id={name} type="number" data-measure-min-twip="0" data-measure-max-twip={max} inputMode="decimal" value={value} onChange={(e) => pageSetupHooks(scope).setDistance(name, e.currentTarget.value)} />
      <span data-measure-suffix="">in</span>
    </span>
  );
}

function OrientationOption({ option, checked, tabStop }: { option: (typeof ORIENTATIONS)[number]; checked: boolean; tabStop: boolean }) {
  const { t } = useT();
  const scope = useScope();
  const ref = useElementRef<HTMLButtonElement>(`pageOrientation:${option.value}`);
  return (
    <button
      ref={ref}
      type="button"
      data-orientation={option.value}
      role="radio"
      aria-checked={checked}
      tabIndex={tabStop ? 0 : -1}
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => {
        e.preventDefault();
        pageSetupHooks(scope).pickOrientation(option.value, false);
      }}
    >
      <span className="ms" aria-hidden="true">
        {option.icon}
      </span>
      <span>{t(option.label)}</span>
    </button>
  );
}

/** `editor.html` line 2052: Layout ▸ Page setup, from `pageSetupSlice` (`page_setup.ts`). The paper size, the
 *  custom size's fields, the margin fields and chips and the column widths are written by `page_presets.ts` and
 *  `page_columns.ts` too, so they keep their state on their elements. */
export function PageSetupMenu() {
  const { t } = useT();
  const scope = useScope();
  const hooks = pageSetupHooks(scope);
  const overlay = useModalOverlay("pageSetup");
  const paperRef = useElementRef<HTMLSelectElement>("pagePaperPreset");
  const customSizeRef = useElementRef<HTMLDivElement>("pageCustomSize");
  const marginsPresetRef = useElementRef<HTMLDivElement>("pageMarginsPreset");
  const columnCountRef = useElementRef<HTMLSelectElement>("pageColumnCount");
  const separatorRef = useElementRef<HTMLInputElement>("pageColumnSeparator");
  const equalRef = useElementRef<HTMLInputElement>("pageColumnEqual");
  const sections = useSlice(pageSetupSlice, (s) => s.sections);
  const section = useSlice(pageSetupSlice, (s) => s.section);
  const orientation = useSlice(pageSetupSlice, (s) => s.orientation);
  const verticalAlignment = useSlice(pageSetupSlice, (s) => s.verticalAlignment);
  const mirror = useSlice(pageSetupSlice, (s) => s.mirror);
  const pageColor = useSlice(pageSetupSlice, (s) => s.pageColor);
  const columnCount = useSlice(pageSetupSlice, (s) => s.columnCount);
  const columnSeparator = useSlice(pageSetupSlice, (s) => s.columnSeparator);
  const advancedOpen = useSlice(pageSetupSlice, (s) => s.advancedOpen);
  const preview = useSlice(pageSetupSlice, (s) => s.preview);
  /** The page-colour control is a swatch and a name, like a select (audit
   *  DIALOGS-10: a bare native colour input stretched to 250px read as an empty
   *  text field). White is named; any other colour is its hex value. */
  const colour = (pageColor || "#ffffff").toLowerCase();
  const orientationKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const at = ORIENTATIONS.findIndex((option) => option.value === (e.target as HTMLElement).dataset.orientation);
    const next = radioIndex(e.key, at, ORIENTATIONS.length);
    if (next === null) return;
    e.preventDefault();
    hooks.pickOrientation(ORIENTATIONS[next]!.value, true);
  };
  return (
    <div id="pageSetupMenu" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="pageSetupTitle" aria-describedby="pageSetupDescription" {...overlay}>
      <section className="dialog-card dialog-card-wide page-setup-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="pageSetupTitle">{t("pageSetupMenu.pageSetup")}</h2>
              <p id="pageSetupDescription">{t("pageSetupMenu.paperMarginsOrientation")}</p>
            </div>
          </div>
          <button id="pageSetupClose" type="button" className="dialog-close" title={t("pageSetupMenu.close.title")} aria-label={t("pageSetupMenu.closePageSetup.label")} onClick={() => hooks.close()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body page-setup-body">
          <div className="ps-fields">
            <div className="dialog-field-grid ps-cols-2">
              <label className="dialog-field">
                <span>{t("pageSetupMenu.paperSize")}</span>
                <select ref={paperRef} id="pagePaperPreset" className="dialog-select">
                  <option value="letter">{t("pagePresets.letterSize")}</option>
                  <option value="legal">{t("pagePresets.legalSize")}</option>
                  <option value="a4">{t("pagePresets.a4Size")}</option>
                  <option value="a5">{t("pagePresets.a5Size")}</option>
                  <option value="custom">{t("pagePresets.customSize")}</option>
                </select>
              </label>
              <div className="dialog-field">
                <span id="pageColorLabel">{t("pageExtras.color")}</span>
                <label className="color-select">
                  <span className="color-select-swatch" id="pageColorSwatch" aria-hidden="true" style={{ "--swatch": colour } as CSSProperties} />
                  <span className="color-select-name" id="pageColorName" aria-hidden="true">
                    {colour === "#ffffff" ? t("pageSetup.colorWhite") : colour.toUpperCase()}
                  </span>
                  <span className="ms color-select-caret" aria-hidden="true">
                    expand_more
                  </span>
                  <input id="pageBackgroundColor" type="color" value={pageColor} aria-labelledby="pageColorLabel pageColorName" onChange={(e) => pageSetupSlice.set(scope, { pageColor: e.currentTarget.value })} />
                </label>
              </div>
            </div>
            <div ref={customSizeRef} className="dialog-field-grid ps-cols-2" id="pageCustomSize" hidden>
              <label className="dialog-field">
                {t("pageSetupMenu.width")}
                <SharedDistance id="pageWidth" min="1440" max="31680" onInput={() => hooks.geometryInput()} />
              </label>
              <label className="dialog-field">
                {t("pageSetupMenu.height")}
                <SharedDistance id="pageHeight" min="1440" max="31680" onInput={() => hooks.geometryInput()} />
              </label>
            </div>
            <div className="dialog-field ps-orientation">
              <span id="pageOrientationLabel">{t("pageSetupMenu.orientation")}</span>
              <div className="segmented orientation-segmented" id="pageOrientationSeg" role="radiogroup" aria-labelledby="pageOrientationLabel" onKeyDown={orientationKeyDown}>
                {ORIENTATIONS.map((option, index) => (
                  <OrientationOption key={option.value} option={option} checked={orientation === option.value} tabStop={orientation === option.value || (orientation === null && index === 0)} />
                ))}
              </div>
            </div>
            <fieldset className="dialog-group ps-margins">
              <legend>{t("pageSetupMenu.margins")}</legend>
              <div ref={marginsPresetRef} className="segmented ps-margin-chips" id="pageMarginsPreset" role="radiogroup" aria-label={t("pagePresets.margins")}>
                <button type="button" data-margins="normal">{t("pagePresets.normal")}</button>
                <button type="button" data-margins="narrow">{t("pagePresets.narrow")}</button>
                <button type="button" data-margins="moderate">{t("pagePresets.moderate")}</button>
                <button type="button" data-margins="wide">{t("pagePresets.wide")}</button>
                <button type="button" data-margins="custom">{t("pagePresets.custom")}</button>
              </div>
              <div className="dialog-field-grid ps-cols-4">
                <label className="dialog-field">
                  {t("pageSetupMenu.top")}
                  <SharedDistance id="pageMarginTop" min="0" max="31680" onInput={() => hooks.geometryInput()} />
                </label>
                <label className="dialog-field">
                  {t("pageSetupMenu.bottom")}
                  <SharedDistance id="pageMarginBottom" min="0" max="31680" onInput={() => hooks.geometryInput()} />
                </label>
                <label className="dialog-field">
                  {t("pageSetupMenu.left")}
                  <SharedDistance id="pageMarginLeft" min="0" max="31680" onInput={() => hooks.geometryInput()} />
                </label>
                <label className="dialog-field">
                  {t("pageSetupMenu.right")}
                  <SharedDistance id="pageMarginRight" min="0" max="31680" onInput={() => hooks.geometryInput()} />
                </label>
              </div>
            </fieldset>
            <details className="dialog-advanced" open={advancedOpen} onToggle={(e) => pageSetupSlice.set(scope, { advancedOpen: e.currentTarget.open })}>
              <summary>
                <span>{t("pageSetupMenu.advanced")}</span>
                <small className="dialog-advanced-hint">{t("pageSetupMenu.advancedHint")}</small>
              </summary>
              <div className="dialog-advanced-body">
                <div className="dialog-field-grid ps-cols-2">
                  <label className="dialog-field">
                    {t("pageSetupMenu.gutter")}
                    <OwnDistanceField id="pageMarginGutter" max="31680" />
                  </label>
                  <label className="dialog-field">
                    {t("pageSetupMenu.verticalAlignment")}
                    <select id="pageVerticalAlignment" className="dialog-select" value={verticalAlignment} onChange={(e) => pageSetupSlice.set(scope, { verticalAlignment: e.currentTarget.value })}>
                      <option value="top">{t("pageSetupMenu.vAlignTop")}</option>
                      <option value="center">{t("pageSetupMenu.vAlignCenter")}</option>
                      <option value="both">{t("pageSetupMenu.vAlignBoth")}</option>
                      <option value="bottom">{t("pageSetupMenu.vAlignBottom")}</option>
                    </select>
                  </label>
                </div>
                <label className="dialog-check">
                  <input id="pageMirrorMargins" type="checkbox" checked={mirror} onChange={(e) => pageSetupSlice.set(scope, { mirror: e.currentTarget.checked })} />
                  <span>{t("pageExtras.mirror")}</span>
                </label>
                <fieldset className="dialog-group">
                  <legend>{t("pageSetupMenu.columns")}</legend>
                  <div className="dialog-field-grid ps-cols-2">
                    <label className="dialog-field">
                      {t("pageSetupMenu.number")}
                      <select ref={columnCountRef} id="pageColumnCount" className="dialog-select" value={columnCount} onChange={(e) => pageSetupSlice.set(scope, { columnCount: e.currentTarget.value })}>
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                        <option value="4">4</option>
                      </select>
                    </label>
                    <label className="dialog-field">
                      {t("pageSetupMenu.spacing")}
                      <OwnDistanceField id="pageColumnGap" max="7200" />
                    </label>
                  </div>
                  <label className="dialog-check">
                    <input ref={separatorRef} id="pageColumnSeparator" type="checkbox" checked={columnSeparator} onChange={(e) => pageSetupSlice.set(scope, { columnSeparator: e.currentTarget.checked })} />
                    <span>{t("pageSetupMenu.lineBetweenColumns")}</span>
                  </label>
                  <label className="dialog-check">
                    <input ref={equalRef} id="pageColumnEqual" type="checkbox" defaultChecked />
                    <span>{t("pageColumns.equal")}</span>
                  </label>
                  <div className="dialog-field-grid ps-cols-2">
                    <label className="dialog-field">
                      <span>{t("pageColumns.width0")}</span>
                      <SharedDistance id="pageColumnWidth0" min="1" max="31680" />
                    </label>
                    <label className="dialog-field">
                      <span>{t("pageColumns.space0")}</span>
                      <SharedDistance id="pageColumnSpace0" min="0" max="31680" />
                    </label>
                    <label className="dialog-field">
                      <span>{t("pageColumns.width1")}</span>
                      <SharedDistance id="pageColumnWidth1" min="1" max="31680" />
                    </label>
                    <label className="dialog-field">
                      <span>{t("pageColumns.space1")}</span>
                      <SharedDistance id="pageColumnSpace1" min="0" max="31680" />
                    </label>
                    <label className="dialog-field">
                      <span>{t("pageColumns.width2")}</span>
                      <SharedDistance id="pageColumnWidth2" min="1" max="31680" />
                    </label>
                    <label className="dialog-field">
                      <span>{t("pageColumns.space2")}</span>
                      <SharedDistance id="pageColumnSpace2" min="0" max="31680" />
                    </label>
                    <label className="dialog-field">
                      <span>{t("pageColumns.width3")}</span>
                      <SharedDistance id="pageColumnWidth3" min="1" max="31680" />
                    </label>
                    <label className="dialog-field">
                      <span>{t("pageColumns.space3")}</span>
                      <SharedDistance id="pageColumnSpace3" min="0" max="31680" />
                    </label>
                  </div>
                </fieldset>
              </div>
            </details>
          </div>
          <div className="page-preview" aria-hidden="true">
            <div
              id="pagePreviewSheet"
              className="page-preview-sheet"
              data-orientation={preview?.orientation ?? "portrait"}
              style={preview ? ({ "--page-ratio": preview.ratio } as CSSProperties) : undefined}
            >
              <div
                id="pagePreviewMargins"
                className="page-preview-margins"
                style={
                  preview
                    ? ({
                        "--preview-margin-top": preview.top,
                        "--preview-margin-bottom": preview.bottom,
                        "--preview-margin-left": preview.left,
                        "--preview-margin-right": preview.right,
                      } as CSSProperties)
                    : undefined
                }
              >
                <span />
                <span />
                <span />
                <span />
              </div>
            </div>
            <span id="pagePreviewLabel" className="page-preview-label">
              {preview?.label ?? t("pageSetupMenu.8271169")}
            </span>
          </div>
        </div>
        <footer className="dialog-foot">
          <label className="dialog-foot-field">
            <span>{t("pageSetupMenu.applyTo")}</span>
            <select id="pageSetupSection" className="dialog-select" value={section} onChange={(e) => hooks.pickSection(e.currentTarget.value)}>
              {sections.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <div className="dialog-actions">
            <button type="button" id="pageSetupCancel" className="dialog-button" onClick={() => hooks.close()}>
              {t("pageSetupMenu.cancel")}
            </button>
            <button type="button" id="pageSetupApply" className="dialog-button dialog-button-primary" onClick={() => hooks.apply()}>
              {t("pageSetupMenu.apply2")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
