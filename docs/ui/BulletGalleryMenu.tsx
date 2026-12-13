// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";

/** `editor.html` line 2814. */
export function BulletGalleryMenu() {
  const { t } = useT();
  return (
    <div ref={useElementRef("bulletGalleryMenu")} id="bulletGalleryMenu" className="context-menu list-gallery-menu" hidden role="menu" aria-label={t("ui.bulletStyle.label")}>
      <button type="button" className="list-gallery-cell" data-spec={"bullet:\u2022"} role="menuitemradio" aria-checked="false" title={t("bulletGalleryMenu.filledRoundBullet.title")} aria-label={t("bulletGalleryMenu.filledRoundBullet.label")}>
        <span className="list-gallery-glyph" aria-hidden="true">
          •
        </span>
      </button>
      <button type="button" className="list-gallery-cell" data-spec={"bullet:\u25e6"} role="menuitemradio" aria-checked="false" title={t("bulletGalleryMenu.hollowRoundBullet.title")} aria-label={t("bulletGalleryMenu.hollowRoundBullet.label")}>
        <span className="list-gallery-glyph" aria-hidden="true">
          ◦
        </span>
      </button>
      <button type="button" className="list-gallery-cell" data-spec={"bullet:\u25aa"} role="menuitemradio" aria-checked="false" title={t("bulletGalleryMenu.filledSquareBullet.title")} aria-label={t("bulletGalleryMenu.filledSquareBullet.label")}>
        <span className="list-gallery-glyph" aria-hidden="true">
          ▪
        </span>
      </button>
      <button type="button" className="list-gallery-cell" data-spec={"bullet:\u2023"} role="menuitemradio" aria-checked="false" title={t("bulletGalleryMenu.triangularBullet.title")} aria-label={t("bulletGalleryMenu.triangularBullet.label")}>
        <span className="list-gallery-glyph" aria-hidden="true">
          ‣
        </span>
      </button>
      <button type="button" className="list-gallery-cell" data-spec={"bullet:\u2013"} role="menuitemradio" aria-checked="false" title={t("bulletGalleryMenu.dashBullet.title")} aria-label={t("bulletGalleryMenu.dashBullet.label")}>
        <span className="list-gallery-glyph" aria-hidden="true">
          –
        </span>
      </button>
      <button type="button" className="list-gallery-cell" data-spec={"bullet:\u00bb"} role="menuitemradio" aria-checked="false" title={t("bulletGalleryMenu.arrowheadBullet.title")} aria-label={t("bulletGalleryMenu.arrowheadBullet.label")}>
        <span className="list-gallery-glyph" aria-hidden="true">
          »
        </span>
      </button>
    </div>
  );
}
