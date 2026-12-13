// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";
import { useGlyphPicker } from "./GlyphPicker";

/** `editor.html` line 4723. */
export function SymbolDialog() {
  const { t } = useT();
  const picker = useGlyphPicker("symbolDialog");
  return (
    <aside ref={useElementRef("symbolDialog")} id="symbolDialog" className="side-panel glyph-panel" {...picker.panel} role="region" aria-labelledby="symbolTitle" aria-describedby="symbolDescription">
      <div className="glyph-panel-content">
        <header className="panel-head">
          <div className="dialog-heading">
            <div>
              <strong id="symbolTitle" className="panel-title">
                {t("symbolDialog.insertSymbol")}
              </strong>
              <small id="symbolDescription">
                {t("symbolDialog.chooseGlyphInsertAt")}
              </small>
            </div>
          </div>
          {" "}
          <button ref={useElementRef("symbolClose")} id="symbolClose" type="button" {...picker.close} className="panel-close" title={t("symbolDialog.close.title")} aria-label={t("symbolDialog.closeInsertSymbol.label")}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        {" "}
        <div className="panel-body glyph-body">
          <input ref={useElementRef("symbolSearch")} id="symbolSearch" type="search" {...picker.search} className="glyph-search" placeholder={t("symbolDialog.searchSymbolsByName.placeholder")} aria-label={t("symbolDialog.searchSymbolsByName.label")} autoComplete="off" spellCheck="false" />
          {" "}
          <div ref={useElementRef("symbolTabs")} id="symbolTabs" className="glyph-tabs" role="tablist" aria-label={t("symbolDialog.symbolCategories.label")}>
            {picker.tabs}
          </div>
          <div ref={useElementRef("symbolGrid")} id="symbolGrid" {...picker.grid} className="glyph-grid" role="group" aria-label={t("symbolDialog.symbols.label")}>
            {picker.cells}
          </div>
          <p ref={useElementRef("symbolEmpty")} id="symbolEmpty" className="glyph-empty" {...picker.empty}>
            {t("symbolDialog.noSymbolsMatchYour")}
          </p>
        </div>
        {" "}
        <footer className="glyph-panel-foot">
          <span>
            {t("symbolDialog.repeatedInsertionStaysActive")}
          </span>
          <button ref={useElementRef("symbolDone")} id="symbolDone" type="button" {...picker.close} className="dialog-button">
            {t("symbolDialog.done")}
          </button>
        </footer>
      </div>
    </aside>
  );
}
