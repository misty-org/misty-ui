// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { chromeSlice, useElementRef } from "../src/scope";

export function AppHeader() {
  const docName = chromeSlice.use((s) => s.docName);
  const docState = chromeSlice.use((s) => s.docState);
  return (
    <header className="app-header">
      <svg className="brand-logo" viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
        <rect width="32" height="32" rx="7" className="brand-ground" />
        <rect x="7" y="9" width="18" height="12" rx="1.5" className="brand-line" />
        <path d="M16 21v4M11 25h10" className="brand-line" />
      </svg>
      <div className="doc-identity">
        <button ref={useElementRef<HTMLButtonElement>("doc-name")} className="doc-name" id="doc-name" type="button" title="Rename (click)" aria-label="Rename the presentation">{docName}</button>
        <input ref={useElementRef<HTMLInputElement>("doc-rename")} className="doc-rename" id="doc-rename" hidden spellCheck="false" autoComplete="off" aria-label="Presentation name" />
        <span ref={useElementRef<HTMLSpanElement>("doc-state")} className="doc-state" id="doc-state">{docState}</span>
      </div>
      <div className="header-right" />
    </header>
  );
}
