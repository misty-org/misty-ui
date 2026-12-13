// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { DocumentChrome } from "./DocumentChrome";
import { CollabSyncChip } from "./CollabSyncChip";
import { PresenceStrip } from "./PresenceStrip";
import { ChromeModeSwitch } from "./ChromeModeSwitch";
import { useControl } from "../src/control_state";
import { useT } from "../src/localize";
import { useCallback } from "react";
import { documentStateSlice } from "../src/document_chrome_wiring";
import { compatibilityChipSlice, saveFormatsSlice } from "../src/save_formats";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { useBootInert } from "../src/engine_boot";

/** `editor.html` line 167. The document-state pill is `paintDocumentState`'s, the compatibility chip
 *  `compat_findings.ts`'s, the editing-mode button's icon, words and mode `header_mode.ts`'s, the toolbar-mode
 *  radios' checks `editor_chrome_modes.ts`'s and the save formats `editor_file_open.ts`'s; Settings' `aria-expanded`
 *  comes from `controlSlice`. */
export function Bar() {
  const bootInert = useBootInert();
  const { t, has } = useT();
  const settings = useControl<HTMLButtonElement>("settingsBtn");
  const settingsElement = useElementRef<HTMLButtonElement>("settingsBtn");
  const settingsControlRef = settings.ref;
  const settingsRef = useCallback((element: HTMLButtonElement | null) => {
    settingsControlRef(element);
    settingsElement(element);
  }, [settingsControlRef, settingsElement]);
  const badge = useSlice(documentStateSlice, (state) => state.badge);
  const scope = useScope();
  const chip = useSlice(compatibilityChipSlice, (state) => state);
  const saveFormats = useSlice(saveFormatsSlice, (state) => state);
  const stateWords = badge ? (badge.key && has(badge.key) ? t(badge.key) : badge.text) : null;
  return (
    <header ref={useElementRef<HTMLElement>("headerBar")} className="bar">
      <DocumentChrome />
      {" "}
      <div className="controls" {...bootInert}>
        <div className="controls-doc">
          <span id="documentState" className="document-state" data-state={badge?.state ?? "opened"} aria-live="polite" title={stateWords ?? undefined}>
            <span className="ms" aria-hidden="true">
              {badge?.icon ?? "check_circle"}
            </span>
            {" "}
            <span ref={useElementRef("documentStateText")} id="documentStateText">
              {stateWords ?? t("documentState.opened")}
            </span>
          </span>
          <CollabSyncChip />
          {" "}
          <button ref={useElementRef<HTMLButtonElement>("compatibilityStatus")} id="compatibilityStatus" className="compatibility-status" type="button" aria-haspopup="dialog" aria-live="polite" hidden={!chip.shown} title={chip.title || undefined}>
            {chip.text}
          </button>
          <PresenceStrip />
        </div>
        {" "}
        <div className="controls-app">
          <div id="headerModeControl" className="header-mode">
            <span id="headerModeCaption" className="sr-only">
              {t("ui.editingMode.label")}
            </span>
            {" "}
            <button id="headerModeBtn" type="button" className="header-mode-btn" title={t("headerMode.title")} aria-haspopup="menu" aria-controls="headerModeMenu" aria-expanded="false" aria-labelledby="headerModeCaption headerModeText" data-mode="editing">
              <span id="headerModeIcon" className="ms" aria-hidden="true">
                edit
              </span>
              {" "}
              <span id="headerModeText" className="header-mode-text" />
              {" "}
              <span className="ms header-mode-caret" aria-hidden="true">
                arrow_drop_down
              </span>
            </button>
          </div>
          {" "}
          <ChromeModeSwitch />
          {" "}
          <input ref={useElementRef<HTMLInputElement>("file")} id="file" type="file" accept=".docx,.odt,.rtf,.pdf,.json,.txt,.md,.markdown,.html,.htm,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.oasis.opendocument.text,application/rtf,text/rtf,application/pdf,application/json,text/plain,text/markdown,text/html" hidden />
          {" "}
          <select
            ref={useElementRef<HTMLSelectElement>("saveFormat")}
            id="saveFormat"
            className="save-format"
            aria-label={t("ui.saveFormat.label")}
            title={t("ui.saveFormat.title")}
            value={saveFormats.value}
            onChange={(event) => saveFormatsSlice.set(scope, { value: event.currentTarget.value })}
            disabled={!saveFormats.options?.length}
            hidden
          >
            {saveFormats.options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {" "}
          <button ref={useElementRef<HTMLButtonElement>("propertiesBtn")} id="propertiesBtn" type="button" className="btn icon-only" title={t("ui.documentProperties.title")} aria-label={t("ui.documentProperties.label")} aria-haspopup="dialog" aria-expanded="false" disabled>
            <span className="ms" aria-hidden="true">
              info
            </span>
          </button>
          {" "}
          <button ref={settingsRef} id="settingsBtn" type="button" className="btn icon-only" title={t("ui.settings.title")} aria-label={t("ui.settings.label")} aria-expanded={settings.state.expanded ?? false}>
            <span className="ms" aria-hidden="true">
              settings
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
