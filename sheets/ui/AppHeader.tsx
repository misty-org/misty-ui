// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { chromeSlice, useElementRef } from "../src/scope";

export function AppHeader() {
  const docName = chromeSlice.use((s) => s.docName);
  const docState = chromeSlice.use((s) => s.docState);
  return (
    <header className="app-header">
      <a className="brand-logo" href="./" title="Misty Sheets" aria-label="Misty Sheets home">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="icon" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2.5" />
          <line x1="3" y1="9" x2="21" y2="9" />
          <line x1="9" y1="9" x2="9" y2="21" />
        </svg>
      </a>
      <span className="doc-identity">
        <button ref={useElementRef("doc-name")} className="doc-name" id="doc-name" type="button" title="Rename (click)" aria-label="Rename the document">{docName}</button>
        <input ref={useElementRef<HTMLInputElement>("doc-rename")} className="doc-rename" id="doc-rename" hidden spellCheck="false" aria-label="Document name" />
        <span ref={useElementRef("doc-state")} className="doc-state" id="doc-state">{docState}</span>
      </span>
      <div className="header-right">
        <div className="settings">
          <button ref={useElementRef("tb-settings")} id="tb-settings" className="tb-icon" title="Settings" aria-label="Settings">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="icon">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
