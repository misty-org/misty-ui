// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function FormulaBar() {
  return (
    <div className="formula-bar">
      <span className="name-box">
        <input ref={useElementRef<HTMLInputElement>("cell-ref")} className="cell-ref" id="cell-ref" spellCheck="false" title="Name box — a cell (B12), range (A1:C5), column band (A:C), row band (2:5), Sheet2!B7, or a comma-separated list" aria-label="Name box" defaultValue="A1" />
        <button ref={useElementRef("name-box-list")} id="name-box-list" className="name-caret" title="Defined names" aria-label="Defined names" aria-haspopup="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="icon-sm"><polyline points="6 9 12 15 18 9" /></svg>
        </button>
      </span>
      <button ref={useElementRef("fx-insert")} className="fx" id="fx-insert" title="Insert function" aria-label="Insert function">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><use href="#fi-math_formula" /></svg>
      </button>
      <textarea ref={useElementRef<HTMLTextAreaElement>("formula-input")} id="formula-input" rows={1} spellCheck="false" wrap="soft" placeholder="value or =formula" />
      <button ref={useElementRef("fx-expand")} className="fx-expand" id="fx-expand" title="Expand the formula bar (Ctrl+Shift+U)" aria-label="Expand the formula bar" aria-expanded="false">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="icon-sm"><polyline points="6 9 12 15 18 9" /></svg>
      </button>
    </div>
  );
}
