// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { createCompatibilityFindings } from "./compat_findings";
import type { CompatibilityFindingsIo } from "./compat_findings";
import { reflectControl } from "./control_state";
import type { DocumentStateBadge } from "./localize";
import { registerModal } from "./modal";
import { currentScope, defineSlice, elementOf } from "./scope";
import { documentStateBadge } from "./status_policy";

/** The header's document-state pill: the state it names, its icon, and its words (the catalogue key, with the
 *  English it falls back to), which `ui/Bar.tsx` renders in the language now in force. Null until it is first
 *  painted, when the pill reads as the markup wrote it. */
export const documentStateSlice = defineSlice("documentState", () => ({
  badge: null as DocumentStateBadge | null,
}));

export function installDocumentChromeOpenWiring() {
  const scope = currentScope();
  const fileEl = elementOf<HTMLInputElement>(scope, "file")!;
  // The header's Open button. It is the only keyboard route into the app before a
  // document exists, so it owns the file picker rather than the picker owning it.
  const openBtn = elementOf<HTMLButtonElement>(scope, "openBtn");
  if (openBtn) openBtn.addEventListener("click", () => fileEl.click());
  const propertiesBtn = elementOf<HTMLButtonElement>(scope, "propertiesBtn")!;
  const headerBar = elementOf(scope, "headerBar");
  const settingsBtn = elementOf<HTMLButtonElement>(scope, "settingsBtn")!;

  function disableOpen() {
    reflectControl(fileEl, { disabled: true }, scope);
    if (openBtn) reflectControl(openBtn, { disabled: true }, scope);
  }

  return { fileEl, openBtn, propertiesBtn, headerBar, settingsBtn, disableOpen };
}

export interface DocumentChromeWiringDeps {
  fallbackFocus: CompatibilityFindingsIo["fallbackFocus"];
}

export function installDocumentChromeWiring({ fallbackFocus }: DocumentChromeWiringDeps) {
  const scope = currentScope();
  const saveBtn = elementOf<HTMLButtonElement>(scope, "save");
  const saveFormatEl = elementOf<HTMLSelectElement>(scope, "saveFormat")!;
  // The findings chip is a button that opens them (`compat_findings.mjs`), not a count leading nowhere.
  const compatFindings = createCompatibilityFindings({ chip: elementOf<HTMLElement>(scope, "compatibilityStatus"), registerModal, fallbackFocus });
  const documentChrome = elementOf<HTMLElement>(scope, "documentChrome");
  // The menu bar is the ONLY entry point now that Open has left the header, so it
  // can no longer wait for a document — a fresh editor would otherwise have no
  // keyboard- or pointer-reachable way to open or create one. The `noDoc` commands
  // (New, Open) are the only ones enabled until a document exists; every other row
  // renders disabled, which is the honest state rather than a hidden one.
  if (documentChrome) reflectControl(documentChrome, { hidden: false }, scope);
  const docTitleEl = elementOf<HTMLInputElement>(scope, "docTitle")!;
  const documentStateText = elementOf<HTMLElement>(scope, "documentStateText")!;

  function setDocumentState(state: Parameters<typeof documentStateBadge>[0]) {
    documentStateSlice.set(scope, { badge: documentStateBadge(state) });
  }

  return { saveBtn, saveFormatEl, compatFindings, documentChrome, docTitleEl, documentStateText, setDocumentState };
}
