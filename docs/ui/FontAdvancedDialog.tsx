// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useLayoutEffect, useRef, type ChangeEvent } from "react";
import { fontAdvancedElement, fontAdvancedHooks, fontAdvancedSlice } from "../src/font_advanced";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

const EMPHASIS = [
  { value: "none", label: "lineNumbersMenu.none" },
  { value: "dot", label: "fontAdvanced.dot" },
  { value: "comma", label: "fontAdvanced.comma" },
  { value: "circle", label: "fontAdvanced.circle" },
  { value: "under_dot", label: "fontAdvanced.underDot" },
] as const;

const BORDERS = [
  { value: "none", label: "lineNumbersMenu.none" },
  { value: "imported", label: "paragraphAdvanced.importedStyle" },
  { value: "single", label: "paragraphAdvanced.bordersingle" },
  { value: "double", label: "paragraphAdvanced.borderdouble" },
  { value: "dotted", label: "paragraphAdvanced.borderdotted" },
  { value: "dashed", label: "paragraphAdvanced.borderdashed" },
] as const;

/** A checkbox whose mixed state (`indeterminate`, which has no attribute) follows the slice. */
function MixedCheck({
  id,
  checked,
  indeterminate,
  onChange,
  extra,
}: {
  id: string;
  checked: boolean;
  indeterminate: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  extra: { "data-character"?: string; "data-ligature"?: string };
}) {
  const own = useRef<HTMLInputElement | null>(null);
  const handOver = useElementRef<HTMLInputElement>(fontAdvancedElement(id));
  useLayoutEffect(() => {
    if (own.current) own.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={(element) => {
        own.current = element;
        handOver(element);
      }}
      id={id}
      {...extra}
      type="checkbox"
      checked={checked}
      onChange={onChange}
    />
  );
}

/** `editor.html` line 2898: Format ▸ Font, from `fontAdvancedSlice` (`font_advanced.ts`). */
export function FontAdvancedDialog() {
  const { t } = useT();
  const scope = useScope();
  const hooks = fontAdvancedHooks(scope);
  const overlay = useModalOverlay("fontAdvanced");
  const advanced = useSlice(fontAdvancedSlice, (s) => s.advanced);
  const checks = useSlice(fontAdvancedSlice, (s) => s.checks);
  const fields = useSlice(fontAdvancedSlice, (s) => s.fields);
  const mixed = useSlice(fontAdvancedSlice, (s) => s.mixed);
  const ligatures = useSlice(fontAdvancedSlice, (s) => s.ligatures);
  const ligaturesMixed = useSlice(fontAdvancedSlice, (s) => s.ligaturesMixed);
  const border = useSlice(fontAdvancedSlice, (s) => s.border);
  const borderMixed = useSlice(fontAdvancedSlice, (s) => s.borderMixed);
  const borderColor = useSlice(fontAdvancedSlice, (s) => s.borderColor);
  const borderWidth = useSlice(fontAdvancedSlice, (s) => s.borderWidth);
  const fontTab = useElementRef<HTMLButtonElement>(fontAdvancedElement("fontTab"));
  const advancedTab = useElementRef<HTMLButtonElement>(fontAdvancedElement("fontAdvancedTab"));
  const emphasisRef = useElementRef<HTMLSelectElement>(fontAdvancedElement("font-emphasis"));
  const borderRef = useElementRef<HTMLSelectElement>(fontAdvancedElement("font-border"));
  const widthRef = useElementRef<HTMLInputElement>(fontAdvancedElement("font-borderWidth"));
  const metricRefs = {
    characterSpacingTwips: useElementRef<HTMLInputElement>(fontAdvancedElement("font-characterSpacingTwips")),
    characterScalePercent: useElementRef<HTMLInputElement>(fontAdvancedElement("font-characterScalePercent")),
    positionHalfPoints: useElementRef<HTMLInputElement>(fontAdvancedElement("font-positionHalfPoints")),
    kerningHalfPoints: useElementRef<HTMLInputElement>(fontAdvancedElement("font-kerningHalfPoints")),
  };
  const borderOff = !border || border === "none" || border === "__mixed";
  const placeholder = (key: string) => (mixed === null ? undefined : mixed[key] ? t("indentSpecial.mixed") : t("fontAdvanced.inherit"));
  return (
    <div id="fontAdvancedDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="fontAdvancedTitle" aria-describedby="fontAdvancedDescription" {...overlay}>
      <section className="dialog-card font-advanced-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <span className="dialog-heading-icon ms" aria-hidden="true">
              text_format
            </span>
            <div>
              <h2 id="fontAdvancedTitle">{t("fontFamily.font")}</h2>
            </div>
          </div>
          <button id="fontAdvancedClose" type="button" className="dialog-close" aria-label={t("splitCellDialog.close.title")} onClick={() => hooks.cancel()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <form id="fontAdvancedForm" className="font-advanced-form" noValidate onSubmit={(e) => hooks.submit(e.nativeEvent)}>
          <div className="dialog-body">
            <p className="dialog-field-note" id="fontAdvancedDescription">
              {t("fontAdvanced.description")}
            </p>
            <div className="link-mode font-advanced-tabs" role="tablist" aria-labelledby="fontAdvancedTitle">
              <button
                ref={fontTab}
                id="fontTab"
                className={`link-mode-tab${!advanced ? " is-active" : ""}`}
                type="button"
                tabIndex={!advanced ? 0 : -1}
                role="tab"
                aria-selected={!advanced}
                aria-controls="fontEffectsPanel"
                onClick={() => hooks.tab(false)}
                onKeyDown={(e) => hooks.tabKey(false, e.nativeEvent)}
              >
                {t("fontFamily.font")}
              </button>
              <button
                ref={advancedTab}
                id="fontAdvancedTab"
                className={`link-mode-tab${advanced ? " is-active" : ""}`}
                type="button"
                tabIndex={advanced ? 0 : -1}
                role="tab"
                aria-selected={advanced}
                aria-controls="fontMetricsPanel"
                onClick={() => hooks.tab(true)}
                onKeyDown={(e) => hooks.tabKey(true, e.nativeEvent)}
              >
                {t("fontAdvanced.advanced")}
              </button>
            </div>
            <div id="fontEffectsPanel" role="tabpanel" aria-labelledby="fontTab" hidden={advanced}>
              <div className="font-advanced-checks">
                <label className="dialog-check">
                  <MixedCheck id="font-allCaps" extra={{ "data-character": "allCaps" }} checked={!!checks.allCaps} indeterminate={!!mixed?.allCaps} onChange={(e) => hooks.check("allCaps", e.currentTarget.checked)} />
                  <span>{t("fontAdvanced.allCaps")}</span>
                </label>
                <label className="dialog-check">
                  <MixedCheck id="font-smallCaps" extra={{ "data-character": "smallCaps" }} checked={!!checks.smallCaps} indeterminate={!!mixed?.smallCaps} onChange={(e) => hooks.check("smallCaps", e.currentTarget.checked)} />
                  <span>{t("fontAdvanced.smallCaps")}</span>
                </label>
                <label className="dialog-check">
                  <MixedCheck id="font-doubleStrike" extra={{ "data-character": "doubleStrike" }} checked={!!checks.doubleStrike} indeterminate={!!mixed?.doubleStrike} onChange={(e) => hooks.check("doubleStrike", e.currentTarget.checked)} />
                  <span>{t("fontAdvanced.doubleStrike")}</span>
                </label>
                <label className="dialog-check">
                  <MixedCheck id="font-outline" extra={{ "data-character": "outline" }} checked={!!checks.outline} indeterminate={!!mixed?.outline} onChange={(e) => hooks.check("outline", e.currentTarget.checked)} />
                  <span>{t("ui.outline.label")}</span>
                </label>
                <label className="dialog-check">
                  <MixedCheck id="font-shadow" extra={{ "data-character": "shadow" }} checked={!!checks.shadow} indeterminate={!!mixed?.shadow} onChange={(e) => hooks.check("shadow", e.currentTarget.checked)} />
                  <span>{t("fontAdvanced.shadow")}</span>
                </label>
                <label className="dialog-check">
                  <MixedCheck id="font-emboss" extra={{ "data-character": "emboss" }} checked={!!checks.emboss} indeterminate={!!mixed?.emboss} onChange={(e) => hooks.check("emboss", e.currentTarget.checked)} />
                  <span>{t("fontAdvanced.emboss")}</span>
                </label>
                <label className="dialog-check">
                  <MixedCheck id="font-imprint" extra={{ "data-character": "imprint" }} checked={!!checks.imprint} indeterminate={!!mixed?.imprint} onChange={(e) => hooks.check("imprint", e.currentTarget.checked)} />
                  <span>{t("fontAdvanced.imprint")}</span>
                </label>
              </div>
              <div className="dialog-field-grid font-advanced-borders">
                <label className="dialog-field">
                  <span>{t("fontAdvanced.emphasis")}</span>
                  <select ref={emphasisRef} id="font-emphasis" className="dialog-select" data-character="emphasis" value={fields.emphasis ?? ""} onChange={(e) => hooks.field("emphasis", e.currentTarget.value)}>
                    <option value="__mixed" disabled hidden={!mixed?.emphasis}>
                      {t("indentSpecial.mixed")}
                    </option>
                    <option value="">{t("fontAdvanced.inherit")}</option>
                    {EMPHASIS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {t(option.label)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="dialog-field">
                  <span>{t("fontAdvanced.border")}</span>
                  <select ref={borderRef} id="font-border" className="dialog-select" value={border} onChange={(e) => hooks.borderField("font-border", e.currentTarget.value)}>
                    <option value="__mixed" disabled hidden={!borderMixed}>
                      {t("indentSpecial.mixed")}
                    </option>
                    <option value="">{t("fontAdvanced.inherit")}</option>
                    {BORDERS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {t(option.label)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="dialog-field">
                  <span>{t("paragraphPropertiesPanel.borderColor.label")}</span>
                  <input id="font-borderColor" type="color" value={borderColor} disabled={borderOff} onChange={(e) => hooks.borderField("font-borderColor", e.currentTarget.value)} />
                </label>
                <label className="dialog-field">
                  <span>{t("paragraphAdvanced.borderWidth")}</span>
                  <input ref={widthRef} id="font-borderWidth" type="number" min="0.25" max="12" step="0.125" value={borderWidth} disabled={borderOff} onChange={(e) => hooks.borderField("font-borderWidth", e.currentTarget.value)} />
                </label>
              </div>
              <p id="font-borderImportedNote" className="dialog-field-note" hidden={border !== "imported"}>
                {t("paragraphAdvanced.importedNote")}
              </p>
            </div>
            <div id="fontMetricsPanel" role="tabpanel" aria-labelledby="fontAdvancedTab" hidden={!advanced}>
              <div className="dialog-field-grid">
                <label className="dialog-field">
                  <span>{t("fontAdvanced.spacing")}</span>
                  <input ref={metricRefs.characterSpacingTwips} id="font-characterSpacingTwips" data-character="characterSpacingTwips" type="number" min="-1584" max="1584" step="0.05" value={fields.characterSpacingTwips ?? ""} placeholder={placeholder("characterSpacingTwips")} onChange={(e) => hooks.field("characterSpacingTwips", e.currentTarget.value)} />
                </label>
                <label className="dialog-field">
                  <span>{t("fontAdvanced.scale")}</span>
                  <input ref={metricRefs.characterScalePercent} id="font-characterScalePercent" data-character="characterScalePercent" type="number" min="1" max="600" step="1" value={fields.characterScalePercent ?? ""} placeholder={placeholder("characterScalePercent")} onChange={(e) => hooks.field("characterScalePercent", e.currentTarget.value)} />
                </label>
                <label className="dialog-field">
                  <span>{t("fontAdvanced.position")}</span>
                  <input ref={metricRefs.positionHalfPoints} id="font-positionHalfPoints" data-character="positionHalfPoints" type="number" min="-15840" max="15840" step="0.5" value={fields.positionHalfPoints ?? ""} placeholder={placeholder("positionHalfPoints")} onChange={(e) => hooks.field("positionHalfPoints", e.currentTarget.value)} />
                </label>
                <label className="dialog-field">
                  <span>{t("fontAdvanced.kerning")}</span>
                  <input ref={metricRefs.kerningHalfPoints} id="font-kerningHalfPoints" data-character="kerningHalfPoints" type="number" min="0" max="32767" step="0.5" value={fields.kerningHalfPoints ?? ""} placeholder={placeholder("kerningHalfPoints")} onChange={(e) => hooks.field("kerningHalfPoints", e.currentTarget.value)} />
                </label>
              </div>
              <fieldset className="font-advanced-group">
                <legend className="settings-label">{t("fontAdvanced.ligatures")}</legend>
                <div className="font-advanced-checks">
                  <label className="dialog-check">
                    <MixedCheck id="font-ligature-standard" extra={{ "data-ligature": "1" }} checked={!!ligatures[1]} indeterminate={!!ligaturesMixed[1]} onChange={(e) => hooks.ligature(1, e.currentTarget.checked)} />
                    <span>{t("fontAdvanced.standard")}</span>
                  </label>
                  <label className="dialog-check">
                    <MixedCheck id="font-ligature-contextual" extra={{ "data-ligature": "2" }} checked={!!ligatures[2]} indeterminate={!!ligaturesMixed[2]} onChange={(e) => hooks.ligature(2, e.currentTarget.checked)} />
                    <span>{t("fontAdvanced.contextual")}</span>
                  </label>
                  <label className="dialog-check">
                    <MixedCheck id="font-ligature-historical" extra={{ "data-ligature": "4" }} checked={!!ligatures[4]} indeterminate={!!ligaturesMixed[4]} onChange={(e) => hooks.ligature(4, e.currentTarget.checked)} />
                    <span>{t("fontAdvanced.historical")}</span>
                  </label>
                  <label className="dialog-check">
                    <MixedCheck id="font-ligature-discretional" extra={{ "data-ligature": "8" }} checked={!!ligatures[8]} indeterminate={!!ligaturesMixed[8]} onChange={(e) => hooks.ligature(8, e.currentTarget.checked)} />
                    <span>{t("fontAdvanced.discretional")}</span>
                  </label>
                </div>
                <button id="font-ligature-reset" className="dialog-button" type="button" onClick={() => hooks.resetLigatures()}>
                  {t("fontAdvanced.inherit")}
                </button>
              </fieldset>
            </div>
          </div>
          <footer className="dialog-foot">
            <div className="dialog-actions">
              <button id="fontAdvancedCancel" type="button" className="dialog-button" onClick={() => hooks.cancel()}>
                {t("altTextDialog.cancel")}
              </button>
              <button id="fontAdvancedApply" type="submit" className="dialog-button dialog-button-primary">
                {t("altTextDialog.apply")}
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
}
