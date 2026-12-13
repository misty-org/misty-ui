// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";
import { useGlyphPicker } from "./GlyphPicker";

/** `editor.html` line 4736. */
export function EmojiDialog() {
  const { t } = useT();
  const picker = useGlyphPicker("emojiDialog");
  return (
    <aside ref={useElementRef("emojiDialog")} id="emojiDialog" className="side-panel glyph-panel" {...picker.panel} role="region" aria-labelledby="emojiTitle" aria-describedby="emojiDescription">
      <div className="glyph-panel-content">
        <header className="panel-head">
          <div className="dialog-heading">
            <div>
              <strong id="emojiTitle" className="panel-title">
                {t("emojiDialog.insertEmoji")}
              </strong>
              <small id="emojiDescription">
                {t("emojiDialog.chooseGlyphInsertAt")}
              </small>
            </div>
          </div>
          {" "}
          <button ref={useElementRef("emojiClose")} id="emojiClose" type="button" {...picker.close} className="panel-close" title={t("emojiDialog.close.title")} aria-label={t("emojiDialog.closeInsertEmoji.label")}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        {" "}
        <div className="panel-body glyph-body">
          <input ref={useElementRef("emojiSearch")} id="emojiSearch" type="search" {...picker.search} className="glyph-search" placeholder={t("emojiDialog.searchEmojiByName.placeholder")} aria-label={t("emojiDialog.searchEmojiByName.label")} autoComplete="off" spellCheck="false" />
          {" "}
          <div ref={useElementRef("emojiTabs")} id="emojiTabs" className="glyph-tabs" role="tablist" aria-label={t("emojiDialog.emojiCategories.label")}>
            {picker.tabs}
          </div>
          <div ref={useElementRef("emojiGrid")} id="emojiGrid" {...picker.grid} className="glyph-grid glyph-grid-emoji" role="group" aria-label={t("emojiDialog.emoji.label")}>
            {picker.cells}
          </div>
          <p ref={useElementRef("emojiEmpty")} id="emojiEmpty" className="glyph-empty" {...picker.empty}>
            {t("emojiDialog.noEmojiMatchYour")}
          </p>
        </div>
        {" "}
        <footer className="glyph-panel-foot">
          <span>
            {t("emojiDialog.repeatedInsertionStaysActive")}
          </span>
          <button ref={useElementRef("emojiDone")} id="emojiDone" type="button" {...picker.close} className="dialog-button">
            {t("emojiDialog.done")}
          </button>
        </footer>
      </div>
    </aside>
  );
}
