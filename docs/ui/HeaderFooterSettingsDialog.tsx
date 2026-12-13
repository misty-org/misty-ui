// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { headerFooterSettingsHooks, headerFooterSettingsSlice } from "../src/header_footer_settings";

const NUMBER_FORMATS = [
  { value: "decimal", label: "numberFormat.decimal" },
  { value: "lowerLetter", label: "numberFormat.lowerLetter" },
  { value: "upperLetter", label: "numberFormat.upperLetter" },
  { value: "lowerRoman", label: "numberFormat.lowerRoman" },
  { value: "upperRoman", label: "numberFormat.upperRoman" },
] as const;

/** `editor.html` line 2192: Insert ▸ Header and footer settings, from `headerFooterSettingsSlice`
 *  (`header_footer_settings.ts`). */
export function HeaderFooterSettingsDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("headerFooterSettings");
  const headerRef = useElementRef<HTMLInputElement>("headerFromTop");
  const sections = useSlice(headerFooterSettingsSlice, (s) => s.sections);
  const section = useSlice(headerFooterSettingsSlice, (s) => s.section);
  const headerFromTop = useSlice(headerFooterSettingsSlice, (s) => s.headerFromTop);
  const footerFromBottom = useSlice(headerFooterSettingsSlice, (s) => s.footerFromBottom);
  const diffFirst = useSlice(headerFooterSettingsSlice, (s) => s.diffFirst);
  const diffOddEven = useSlice(headerFooterSettingsSlice, (s) => s.diffOddEven);
  const links = useSlice(headerFooterSettingsSlice, (s) => s.links);
  const firstSection = useSlice(headerFooterSettingsSlice, (s) => s.firstSection);
  const restart = useSlice(headerFooterSettingsSlice, (s) => s.restart);
  const numberStart = useSlice(headerFooterSettingsSlice, (s) => s.numberStart);
  const numberFormat = useSlice(headerFooterSettingsSlice, (s) => s.numberFormat);
  const hooks = headerFooterSettingsHooks(scope);
  return (
    <div id="headerFooterSettingsDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="headerFooterSettingsTitle" aria-describedby="headerFooterSettingsDescription" {...overlay}>
      <section className="dialog-card header-footer-settings-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="headerFooterSettingsTitle">{t("headerFooterSettingsDialog.title")}</h2>
              <p id="headerFooterSettingsDescription">{t("headerFooterSettingsDialog.descriptionShort")}</p>
            </div>
          </div>
          <button id="headerFooterSettingsClose" type="button" className="dialog-close" title={t("headerFooterSettingsDialog.close.title")} aria-label={t("headerFooterSettingsDialog.close.label")} onClick={() => hooks.close()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body header-footer-settings-body">
          <fieldset className="dialog-group dialog-group-span">
            <legend>{t("headerFooterSettingsDialog.applyTo")}</legend>
            <label className="dialog-field">
              {t("headerFooterSettingsDialog.section")}
              <select id="headerFooterSection" className="dialog-select" value={section} onChange={(e) => hooks.pickSection(e.currentTarget.value)}>
                {sections.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>
          <fieldset className="dialog-group dialog-group-span">
            <legend>{t("headerFooterSettingsDialog.position")}</legend>
            <div className="dialog-field-grid">
              <label className="dialog-field">
                {t("headerFooterSettingsDialog.headerFromTop")}
                <span className="number-control">
                  <input ref={headerRef} id="headerFromTop" type="number" min="0" max="22" step="0.01" inputMode="decimal" value={headerFromTop} onChange={(e) => headerFooterSettingsSlice.set(scope, { headerFromTop: e.currentTarget.value })} />
                  <span>in</span>
                </span>
              </label>
              <label className="dialog-field">
                {t("headerFooterSettingsDialog.footerFromBottom")}
                <span className="number-control">
                  <input id="footerFromBottom" type="number" min="0" max="22" step="0.01" inputMode="decimal" value={footerFromBottom} onChange={(e) => headerFooterSettingsSlice.set(scope, { footerFromBottom: e.currentTarget.value })} />
                  <span>in</span>
                </span>
              </label>
            </div>
          </fieldset>
          <fieldset className="dialog-group">
            <legend>{t("headerFooterSettingsDialog.options")}</legend>
            <label className="dialog-check">
              <input id="headerFooterDiffOddEven" type="checkbox" checked={diffOddEven} onChange={() => hooks.toggleVariant("evenOdd")} />
              <span>{t("headerFooterSettingsDialog.diffOddEven")}</span>
            </label>
            <label className="dialog-check">
              <input id="headerFooterDiffFirst" type="checkbox" checked={diffFirst} onChange={() => hooks.toggleVariant("firstPage")} />
              <span>{t("headerFooterSettingsDialog.diffFirst")}</span>
            </label>
            <label className="dialog-check">
              <input id="headerFooterLinkHeader" type="checkbox" aria-describedby="headerFooterLinkReason" checked={links.header.checked} disabled={links.header.disabled} onChange={(e) => hooks.setLinked("header", e.currentTarget.checked)} />
              <span>{t("headerFooterSettingsDialog.linkHeader")}</span>
            </label>
            <label className="dialog-check">
              <input id="headerFooterLinkFooter" type="checkbox" aria-describedby="headerFooterLinkReason" checked={links.footer.checked} disabled={links.footer.disabled} onChange={(e) => hooks.setLinked("footer", e.currentTarget.checked)} />
              <span>{t("headerFooterSettingsDialog.linkFooter")}</span>
            </label>
            <p id="headerFooterLinkReason" className="dialog-note" hidden={!firstSection}>
              {t("headerFooterSettingsDialog.firstSectionReason")}
            </p>
          </fieldset>
          <fieldset className="dialog-group">
            <legend>{t("headerFooterSettingsDialog.pageNumbering")}</legend>
            <label className="dialog-check">
              <input id="pageNumberContinue" type="radio" name="pageNumberStartMode" value="continue" checked={!restart} onChange={() => headerFooterSettingsSlice.set(scope, { restart: false })} />
              <span>{t("headerFooterSettingsDialog.continueFromPrevious")}</span>
            </label>
            <label className="dialog-check">
              <input id="pageNumberRestart" type="radio" name="pageNumberStartMode" value="startAt" checked={restart} onChange={() => headerFooterSettingsSlice.set(scope, { restart: true })} />
              <span>{t("headerFooterSettingsDialog.startAt")}</span>
              <span className="number-control">
                <input id="pageNumberStart" type="number" min="0" max="1000000" step="1" inputMode="numeric" aria-label={t("headerFooterSettingsDialog.startAt")} value={numberStart} onChange={(e) => hooks.setNumberStart(e.currentTarget.value)} />
              </span>
            </label>
            <label className="dialog-field">
              {t("headerFooterSettingsDialog.numberFormat")}
              <select id="pageNumberFormat" className="dialog-select" value={numberFormat} onChange={(e) => headerFooterSettingsSlice.set(scope, { numberFormat: e.currentTarget.value })}>
                {numberFormat === "" ? <option value="" hidden /> : null}
                {NUMBER_FORMATS.map((format) => (
                  <option key={format.value} value={format.value}>
                    {t(format.label)}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button type="button" id="headerFooterSettingsCancel" className="dialog-button" onClick={() => hooks.close()}>
              {t("headerFooterSettingsDialog.cancel")}
            </button>
            {" "}
            <button type="button" id="headerFooterSettingsApply" className="dialog-button dialog-button-primary" onClick={() => hooks.apply()}>
              {t("headerFooterSettingsDialog.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
