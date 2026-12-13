// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useEffect, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { radioIndex } from "../src/radio_group";
import { elementOf, useElementRef, useScope, useSlice } from "../src/scope";
import { settingsHooks, settingsSlice } from "../src/editor_settings";
import { measurementUnitsLocal, measurementUnitsSlice } from "../src/measurement_units";
import { runCommand } from "../src/control_state";
import { LanguagePicker } from "./LanguagePicker";

const TABS = [
  { page: "general", panel: "settingsPageGeneral", icon: "tune", label: "settingsNav.general" },
  { page: "proofing", panel: "settingsPageProofing", icon: "spellcheck", label: "settingsNav.proofing" },
  { page: "autocorrect", panel: "settingsPageAutocorrect", icon: "auto_fix_high", label: "settingsPanel.autoCorrect" },
  { page: "saving", panel: "settingsPageSaving", icon: "save", label: "settingsNav.saving" },
  { page: "about", panel: "settingsPageAbout", icon: "info", label: "settingsNav.about" },
] as const;

const THEMES = [
  { theme: "system", label: "themeSeg.system" },
  { theme: "light", label: "themeSeg.light" },
  { theme: "dark", label: "themeSeg.dark" },
] as const;

const ACCENTS = [
  { accent: "#e2622a", name: "orange" },
  { accent: "#3355c4", name: "blue" },
  { accent: "#2aa775", name: "green" },
  { accent: "#8a63d2", name: "purple" },
  { accent: "#d64562", name: "rose" },
  { accent: "#c88a1a", name: "amber" },
] as const;

function SettingsTab({ id, tab, current }: { id: string; tab: (typeof TABS)[number]; current: string }) {
  const { t } = useT();
  const scope = useScope();
  const ref = useElementRef<HTMLButtonElement>(`settingsTab:${tab.page}`);
  const on = tab.page === current;
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const hooks = settingsHooks(scope).hooks;
    const i = TABS.findIndex((candidate) => candidate.page === tab.page);
    const step = ({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 } as Record<string, number | undefined>)[e.key];
    if (step) {
      e.preventDefault();
      hooks?.showPage(TABS[(i + step + TABS.length) % TABS.length].page, true);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      hooks?.showPage(TABS[e.key === "Home" ? 0 : TABS.length - 1].page, true);
    }
  };
  return (
    <button
      ref={ref}
      type="button"
      role="tab"
      id={id}
      aria-controls={tab.panel}
      data-settings-tab={tab.page}
      aria-selected={on}
      tabIndex={on ? 0 : -1}
      onClick={() => settingsHooks(scope).hooks?.showPage(tab.page)}
      onKeyDown={onKeyDown}
    >
      <span className="ms" aria-hidden="true">
        {tab.icon}
      </span>
      <span>{t(tab.label)}</span>
    </button>
  );
}

function ThemeOption({ option, theme }: { option: (typeof THEMES)[number]; theme: string | null }) {
  const { t } = useT();
  const ref = useElementRef<HTMLButtonElement>(`settingsTheme:${option.theme}`);
  const on = option.theme === theme;
  const none = theme === null || !THEMES.some((candidate) => candidate.theme === theme);
  return (
    <button ref={ref} type="button" data-theme={option.theme} role="radio" aria-checked={on} tabIndex={on || (none && option.theme === THEMES[0].theme) ? 0 : -1}>
      {t(option.label)}
    </button>
  );
}

/** `editor.html` line 465: Settings, the dialog that is also the File page's Settings pane, from `settingsSlice`
 *  (`editor_settings.ts`). The language and units pickers' options, the AutoCorrect switches and the AutoCorrect
 *  options button are still written by their own modules (`locale_boot.ts`, `measurement_units.ts`,
 *  `editor_text_input.ts`, `autocorrect_dialog.ts`). */
export function SettingsPanel() {
  const unitSelect = useElementRef<HTMLSelectElement>("measurementUnitSelect");
  const units = useSlice(measurementUnitsSlice, (state) => state.units);
  const unit = useSlice(measurementUnitsSlice, (state) => state.value);
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("settings");
  const body = useElementRef<HTMLDivElement>("settingsBody");
  const page = useSlice(settingsSlice, (state) => state.page);
  const aboutVersion = useSlice(settingsSlice, (state) => state.aboutVersion);
  const theme = useSlice(settingsSlice, (state) => state.theme);
  const accent = useSlice(settingsSlice, (state) => state.accent);
  const accentPinned = useSlice(settingsSlice, (state) => state.accentPinned);
  const customAccent = useSlice(settingsSlice, (state) => state.customAccent);
  const pinReason = useSlice(settingsSlice, (state) => state.pinReason);
  const identityFixed = useSlice(settingsSlice, (state) => state.identityFixed);
  const authorName = useSlice(settingsSlice, (state) => state.authorName);
  const authorInitials = useSlice(settingsSlice, (state) => state.authorInitials);
  const autosave = useSlice(settingsSlice, (state) => state.autosave);
  const autosaveAllowed = useSlice(settingsSlice, (state) => state.autosaveAllowed);
  const spellCheck = useSlice(settingsSlice, (state) => state.spellCheck);
  const grammarCheck = useSlice(settingsSlice, (state) => state.grammarCheck);
  const hooks = () => settingsHooks(scope).hooks;
  const pageTitle = TABS.find((tab) => tab.page === page)?.label ?? TABS[0].label;
  const identityWhy = identityFixed ? t("settingsPanel.identitySetByHost") : undefined;

  // A control revealed from another surface (`surface_reveal.mjs`: the status
  // bar's unit chip, a palette row) may sit on a page that is not showing. Its
  // page comes forward first, or the reveal would focus something hidden.
  useEffect(() => {
    const panel = elementOf(scope, "modal:settings");
    if (!panel) return;
    const onReveal = (event: Event) => {
      const revealed = (event.target as Element | null)?.closest?.<HTMLElement>(".settings-page[data-settings-page]")?.dataset.settingsPage;
      if (revealed) settingsHooks(scope).hooks?.showPage(revealed);
    };
    panel.addEventListener("surface-reveal", onReveal);
    return () => panel.removeEventListener("surface-reveal", onReveal);
  }, [scope]);

  const themeAt = (e: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>) => {
    const option = (e.target as Element | null)?.closest?.<HTMLButtonElement>("[data-theme]") ?? null;
    return option && e.currentTarget.contains(option) && !option.disabled ? option : null;
  };
  const onThemeClick = (e: MouseEvent<HTMLDivElement>) => {
    const option = themeAt(e);
    if (!option) return;
    // Matching `onButton`: a segmented control must not take the caret's
    // selection away from the document the way a plain button press would.
    e.preventDefault();
    hooks()?.selectTheme(option.getAttribute("data-theme")!);
  };
  const onThemeKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const option = themeAt(e);
    const next = radioIndex(e.key, THEMES.findIndex((candidate) => candidate.theme === option?.getAttribute("data-theme")), THEMES.length);
    if (next === null) return;
    // In a radio group the arrows both move focus and change the selection, so
    // arrowing to an option chooses it — no second keypress, which is what
    // makes the group operable at all.
    e.preventDefault();
    hooks()?.selectTheme(THEMES[next].theme, true);
  };

  return (
    <div id="settingsPanel" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="settingsTitle" {...overlay}>
      <section className="dialog-card dialog-card-reference settings-dialog">
        <header className="dialog-head settings-head">
          <div className="dialog-heading">
            <div>
              <h2 id="settingsTitle">{t("settingsPanel.settings")}</h2>
            </div>
          </div>
        </header>
        <nav className="settings-nav" role="tablist" aria-label={t("ui.settings.label")} aria-orientation="vertical">
          <SettingsTab id="settingsTabGeneral" tab={TABS[0]} current={page} />
          <SettingsTab id="settingsTabProofing" tab={TABS[1]} current={page} />
          <SettingsTab id="settingsTabAutocorrect" tab={TABS[2]} current={page} />
          <SettingsTab id="settingsTabSaving" tab={TABS[3]} current={page} />
          <SettingsTab id="settingsTabAbout" tab={TABS[4]} current={page} />
        </nav>
        <div className="settings-main">
          <div className="settings-page-head">
            <h3 id="settingsPageTitle" className="settings-page-title">
              {t(pageTitle)}
            </h3>
            <button id="settingsClose" type="button" className="dialog-close" title={t("settingsPanel.close.title")} aria-label={t("settingsPanel.closeSettings.label")} onClick={() => hooks()?.close()}>
              <span className="ms" aria-hidden="true">
                close
              </span>
            </button>
          </div>
          <div ref={body} className="dialog-body settings-body settings-pages" data-settings-page={page}>
            <section className="settings-page" id="settingsPageGeneral" role="tabpanel" aria-labelledby="settingsTabGeneral" data-settings-page="general" hidden={page !== "general"}>
              <div className="settings-row">
                <div className="settings-row-label">
                  <span className="settings-label" id="themeLabel">
                    {t("settingsPanel.theme")}
                  </span>
                </div>
                <div className="settings-row-control">
                  <div
                    className="segmented"
                    id="themeSeg"
                    role="radiogroup"
                    aria-label={t("settingsPanel.theme.label")}
                    onClick={onThemeClick}
                    onMouseDown={(e) => {
                      if (themeAt(e)) e.preventDefault();
                    }}
                    onKeyDown={onThemeKeyDown}
                  >
                    {THEMES.map((option) => (
                      <ThemeOption key={option.theme} option={option} theme={theme} />
                    ))}
                  </div>
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-label">
                  <label className="settings-label" htmlFor="languageSelect">
                    {t("settings.language.label")}
                  </label>
                  {" "}
                  <small className="settings-help" id="languageNote">
                    {t("settingsD3.languageHelp")}
                  </small>
                </div>
                <div className="settings-row-control">
                  <LanguagePicker />
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-label">
                  <label className="settings-label" htmlFor="measurementUnitSelect" id="measurementUnitLabel">
                    {t("settings.units.label")}
                  </label>
                  {" "}
                  <small className="settings-help" id="measurementUnitHelp">
                    {t("settingsD3.unitsHelp")}
                  </small>
                </div>
                <div className="settings-row-control">
                  <select ref={unitSelect} id="measurementUnitSelect" className="dialog-select" aria-describedby="measurementUnitHelp" value={unit} onChange={(e) => measurementUnitsLocal(scope).choose(e.currentTarget.value)}>
                    {units.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-label">
                  <span className="settings-label" id="accentLabel">
                    {t("settingsPanel.accent")}
                  </span>
                </div>
                <div className="settings-row-control">
                  <div className="swatches" id="accentSwatches" role="group" aria-labelledby="accentLabel">
                    {ACCENTS.map((swatch) => (
                      <button
                        key={swatch.accent}
                        type="button"
                        className="acc"
                        data-accent={swatch.accent}
                        style={{ "--c": swatch.accent } as CSSProperties}
                        title={accentPinned ? pinReason : t(`accentSwatches.${swatch.name}.title`)}
                        aria-label={t(`accentSwatches.${swatch.name}.label`)}
                        aria-pressed={!accentPinned && swatch.accent.toLowerCase() === accent.toLowerCase()}
                        disabled={accentPinned}
                        onClick={() => hooks()?.pickAccent(swatch.accent)}
                      />
                    ))}
                    <label className="acc acc-custom" title={t("accentSwatches.customColor.title")}>
                      <input
                        id="accentCustom"
                        type="color"
                        value={customAccent}
                        disabled={accentPinned}
                        title={accentPinned ? pinReason : undefined}
                        aria-label={t("accentSwatches.customAccentColor.label")}
                        onChange={(e) => hooks()?.pickAccent(e.currentTarget.value)}
                      />
                    </label>
                  </div>
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-label">
                  <label className="settings-label" htmlFor="authorName">
                    {t("settingsD3.yourName")}
                  </label>
                  {" "}
                  <small className="settings-help">{t("settingsD3.yourNameHelp")}</small>
                  {" "}
                  <small id="authorIdentityReason" className="settings-help" hidden={!identityFixed}>
                    {t("settingsPanel.identitySetByHost")}
                  </small>
                </div>
                <div className="settings-row-control">
                  <input
                    id="authorName"
                    className="settings-input"
                    type="text"
                    maxLength={255}
                    placeholder={t("settingsPanel.you.placeholder")}
                    autoComplete="off"
                    value={authorName}
                    disabled={identityFixed}
                    title={identityWhy}
                    aria-describedby={identityFixed ? "authorIdentityReason" : undefined}
                    onChange={(e) => hooks()?.setAuthorName(e.currentTarget.value)}
                  />
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-label">
                  <label className="settings-label" htmlFor="authorInitials">
                    {t("settingsPanel.initials")}
                  </label>
                </div>
                <div className="settings-row-control">
                  <input
                    id="authorInitials"
                    className="settings-input settings-input-short"
                    type="text"
                    maxLength={8}
                    placeholder="Auto"
                    autoComplete="off"
                    value={authorInitials}
                    disabled={identityFixed}
                    title={identityWhy}
                    aria-describedby={identityFixed ? "authorIdentityReason" : undefined}
                    onChange={(e) => hooks()?.setAuthorInitials(e.currentTarget.value)}
                  />
                </div>
              </div>
            </section>
            <section className="settings-page" id="settingsPageProofing" role="tabpanel" aria-labelledby="settingsTabProofing" data-settings-page="proofing" hidden={page !== "proofing"}>
              <div className="settings-row">
                <div className="settings-row-label">
                  <label className="settings-label" htmlFor="spellCheckToggle">
                    {t("settingsPanel.checkSpellingAsYou")}
                  </label>
                  {" "}
                  <small className="settings-help" id="spellCheckHelp">
                    {t("settingsD3.spellingHelp")}
                  </small>
                </div>
                <div className="settings-row-control">
                  <input
                    ref={useElementRef<HTMLInputElement>("spellCheckToggle")}
                    id="spellCheckToggle"
                    className="settings-switch"
                    type="checkbox"
                    role="switch"
                    aria-describedby="spellCheckHelp"
                    checked={spellCheck}
                    onChange={(e) => hooks()?.setSpellCheck(e.currentTarget.checked)}
                  />
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-label">
                  <label className="settings-label" htmlFor="grammarCheckToggle">
                    {t("settingsPanel.checkGrammarAsYou")}
                  </label>
                  {" "}
                  <small className="settings-help" id="grammarCheckHelp">
                    {t("settingsD3.grammarHelp")}
                  </small>
                </div>
                <div className="settings-row-control">
                  <input
                    ref={useElementRef<HTMLInputElement>("grammarCheckToggle")}
                    id="grammarCheckToggle"
                    className="settings-switch"
                    type="checkbox"
                    role="switch"
                    aria-describedby="grammarCheckHelp"
                    checked={grammarCheck}
                    onChange={(e) => hooks()?.setGrammarCheck(e.currentTarget.checked)}
                  />
                </div>
              </div>
            </section>
            <section className="settings-page" id="settingsPageAutocorrect" role="tabpanel" aria-labelledby="settingsTabAutocorrect" data-settings-page="autocorrect" hidden={page !== "autocorrect"}>
              <div className="settings-row">
                <div className="settings-row-label">
                  <label className="settings-label" htmlFor="smartQuotesToggle">
                    {t("settingsPanel.smartQuotes")}
                  </label>
                  {" "}
                  <small className="settings-help" id="smartQuotesHelp">
                    {t("settingsPanel.smartQuotesDetail")}
                  </small>
                </div>
                <div className="settings-row-control">
                  <input id="smartQuotesToggle" className="settings-switch" type="checkbox" role="switch" aria-describedby="smartQuotesHelp" defaultChecked />
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-label">
                  <label className="settings-label" htmlFor="autoFormatListsToggle">
                    {t("settingsPanel.automaticLists")}
                  </label>
                  {" "}
                  <small className="settings-help" id="autoListsHelp">
                    {t("settingsD3.listsHelp")}
                  </small>
                </div>
                <div className="settings-row-control">
                  <input id="autoFormatListsToggle" className="settings-switch" type="checkbox" role="switch" aria-describedby="autoListsHelp" defaultChecked />
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-label">
                  <label className="settings-label" htmlFor="autocorrectToggle">
                    {t("settingsPanel.replaceAsYouType")}
                  </label>
                  {" "}
                  <small className="settings-help" id="replaceHelp">
                    {t("settingsD3.replaceHelp")}
                  </small>
                </div>
                <div className="settings-row-control">
                  <input id="autocorrectToggle" className="settings-switch" type="checkbox" role="switch" aria-describedby="replaceHelp" defaultChecked />
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-label">
                  <span className="settings-label">{t("settingsD3.replaceLists")}</span>
                  {" "}
                  <small className="settings-help">{t("settingsD3.replaceListsHelp")}</small>
                </div>
                <div className="settings-row-control">
                  <button type="button" id="settingsAutoCorrectOptions" className="dialog-button" aria-haspopup="dialog" onClick={(e) => runCommand("tools.autoCorrectOptions", e.currentTarget, e.nativeEvent, scope)}>
                    {t("settingsPanel.autoCorrectOptions")}
                  </button>
                </div>
              </div>
            </section>
            <section className="settings-page" id="settingsPageSaving" role="tabpanel" aria-labelledby="settingsTabSaving" data-settings-page="saving" hidden={page !== "saving"}>
              <div className="settings-row">
                <div className="settings-row-label">
                  <label className="settings-label" htmlFor="autosaveToggle">
                    {t("settingsPanel.keepLocalDraftUnsaved")}
                  </label>
                  {" "}
                  <small className="settings-help" id="draftRetentionNote">
                    {t("settingsD3.draftsHelp")}
                  </small>
                </div>
                <div className="settings-row-control">
                  <input
                    ref={useElementRef<HTMLInputElement>("autosaveToggle")}
                    id="autosaveToggle"
                    className="settings-switch"
                    type="checkbox"
                    role="switch"
                    aria-describedby="draftRetentionNote"
                    checked={autosave}
                    disabled={!autosaveAllowed}
                    title={autosaveAllowed ? "" : "Autosave is off in an embedded editor — the page that embeds it owns saving."}
                    onChange={(e) => hooks()?.setAutosave(e.currentTarget.checked)}
                  />
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-label">
                  <span className="settings-label">{t("settingsD3.savedDrafts")}</span>
                  {" "}
                  <small className="settings-help">{t("settingsD3.savedDraftsHelp")}</small>
                </div>
                <div className="settings-row-control">
                  <button ref={useElementRef<HTMLButtonElement>("draftsClearBtn")} type="button" id="draftsClearBtn" className="dialog-button" disabled={!autosaveAllowed} onClick={() => hooks()?.clearDrafts()}>
                    {t("settingsPanel.deleteSavedDrafts")}
                  </button>
                </div>
              </div>
            </section>
            <section className="settings-page" id="settingsPageAbout" role="tabpanel" aria-labelledby="settingsTabAbout" data-settings-page="about" hidden={page !== "about"}>
              <div className="settings-row">
                <div className="settings-row-label">
                  <span className="settings-label">{t("aboutDialog.engineVersion")}</span>
                </div>
                <div className="settings-row-control">
                  <span id="settingsAboutVersion" className="settings-value">
                    {aboutVersion}
                  </span>
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-label">
                  <span className="settings-label">{t("aboutDialog.licence")}</span>
                </div>
                <div className="settings-row-control">
                  <span className="settings-value">{t("aboutDialog.apache20")}</span>
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-label">
                  <span className="settings-label">{t("aboutDialog.rendering")}</span>
                </div>
                <div className="settings-row-control">
                  <span className="settings-value">{t("settingsD3.renderingLocal")}</span>
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-label">
                  <span className="settings-label">{t("settingsD3.links")}</span>
                </div>
                <div className="settings-row-control settings-links">
                  <a href="https://github.com/CasualOffice/opendoc" rel="noreferrer noopener" target="_blank">
                    {t("aboutDialog.sourceCode")}
                  </a>
                  {" "}
                  <a href="https://github.com/CasualOffice/opendoc/issues" rel="noreferrer noopener" target="_blank">
                    {t("aboutDialog.reportIssue")}
                  </a>
                </div>
              </div>
            </section>
          </div>
        </div>
        <footer className="dialog-foot settings-foot">
          <button type="button" id="settingsReset" className="dialog-button dialog-button-utility" onClick={() => hooks()?.reset()}>
            <span className="ms" aria-hidden="true">
              restart_alt
            </span>
            <span>{t("settingsPanel.resetDefaults")}</span>
          </button>
          <span className="dialog-foot-status" data-foot-note="apply-live">
            {t("settingsD3.appliesLive")}
          </span>
          <div className="dialog-actions">
            <button type="button" id="settingsDone" className="dialog-button dialog-button-primary" onClick={() => hooks()?.close()}>
              {t("bookmarkDialog.done")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
