// SPDX-License-Identifier: Apache-2.0

import { ChevronDown, ChevronUp } from "lucide-react";
import { useScope } from "../src/scope";
import { sheetsUiSlice } from "../src/sheetsUiStore";
import { insertFunctionDialog, toggleFormulaBarExpanded } from "../src/editor.core";
import { openNameBoxList } from "../src/editor.dialogs";

export function FormulaBar() {
  const scope = useScope();
  const expanded = sheetsUiSlice.use((s) => s.formulaExpanded);
  const refMirror = sheetsUiSlice.use((s) => s.refMirror);

  return (
    <div
      className="formula-bar"
      ref={(el) => {
        scope.surface.formulaBar = el;
      }}
    >
      <div className="name-box-wrap">
        <input
          id="cell-ref"
          type="text"
          defaultValue="A1"
          spellCheck={false}
          aria-label="Cell reference or range name"
          ref={(el) => {
            scope.surface.cellRef = el;
          }}
        />
        <button
          id="name-box-list"
          type="button"
          className="name-box-caret"
          title="Defined names"
          aria-label="Defined names"
          aria-haspopup="menu"
          onClick={(e) => {
            e.stopPropagation();
            openNameBoxList();
          }}
        >
          <ChevronDown className="h-3 w-3" strokeWidth={1.75} />
        </button>
      </div>
      <button
        id="fx-insert"
        type="button"
        className="fx"
        title="Insert function"
        aria-label="Insert function"
        onClick={(e) => {
          e.stopPropagation();
          void insertFunctionDialog();
        }}
      >
        fx
      </button>
      <div className="formula-input-wrap">
        <div className="ref-mirror" aria-hidden="true">
          {refMirror?.target === "formula"
            ? refMirror.parts.map(([chunk, color], i) => (
                <span key={i} style={color ? { color } : undefined}>
                  {chunk}
                </span>
              ))
            : null}
        </div>
        <textarea
          id="formula-input"
          rows={1}
          placeholder="Value or =formula"
          spellCheck={false}
          aria-label="Formula bar"
          ref={(el) => {
            scope.surface.formulaInput = el;
          }}
        />
      </div>
      <button
        id="fx-expand"
        type="button"
        className="fx-expand"
        title={expanded ? "Collapse the formula bar (Ctrl+Shift+U)" : "Expand the formula bar (Ctrl+Shift+U)"}
        aria-label={expanded ? "Collapse the formula bar" : "Expand the formula bar"}
        aria-expanded={expanded}
        onClick={(e) => {
          e.stopPropagation();
          toggleFormulaBarExpanded();
        }}
      >
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} />
        ) : (
          <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} />
        )}
      </button>
      <div className="fx-resize" aria-hidden="true" title="Drag to resize the formula bar" />
    </div>
  );
}
