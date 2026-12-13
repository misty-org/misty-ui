// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";

/** `editor.html` line 2823. */
export function NumberGalleryMenu() {
  const { t } = useT();
  return (
    <div ref={useElementRef("numberGalleryMenu")} id="numberGalleryMenu" className="context-menu list-gallery-menu list-gallery-menu-number" hidden role="menu" aria-label={t("ui.numberingFormat.label")}>
      <button type="button" className="list-gallery-cell" data-spec="decimal" role="menuitemradio" aria-checked="false" title="1. 2. 3." aria-label={t("numberGalleryMenu.decimalNumbers.label")}>
        <span className="list-gallery-sample" aria-hidden="true">
          1.
          <br />
          2.
          <br />
          3.
        </span>
      </button>
      <button type="button" className="list-gallery-cell" data-spec="lowerLetter" role="menuitemradio" aria-checked="false" title="a. b. c." aria-label={t("numberGalleryMenu.lowercaseLetters.label")}>
        <span className="list-gallery-sample" aria-hidden="true">
          a.
          <br />
          b.
          <br />
          c.
        </span>
      </button>
      <button type="button" className="list-gallery-cell" data-spec="upperLetter" role="menuitemradio" aria-checked="false" title="A. B. C." aria-label={t("numberGalleryMenu.uppercaseLetters.label")}>
        <span className="list-gallery-sample" aria-hidden="true">
          A.
          <br />
          B.
          <br />
          C.
        </span>
      </button>
      <button type="button" className="list-gallery-cell" data-spec="lowerRoman" role="menuitemradio" aria-checked="false" title={t("numberGalleryMenu.iIiIii.title")} aria-label={t("numberGalleryMenu.lowercaseRomanNumerals.label")}>
        <span className="list-gallery-sample" aria-hidden="true">
          i.
          <br />
          ii.
          <br />
          iii.
        </span>
      </button>
      <button type="button" className="list-gallery-cell" data-spec="upperRoman" role="menuitemradio" aria-checked="false" title={t("numberGalleryMenu.iIiIii.title2")} aria-label={t("numberGalleryMenu.uppercaseRomanNumerals.label")}>
        <span className="list-gallery-sample" aria-hidden="true">
          I.
          <br />
          II.
          <br />
          III.
        </span>
      </button>
    </div>
  );
}
