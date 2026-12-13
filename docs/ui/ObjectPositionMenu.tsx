// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";
import { PositionGalleryRows } from "./ObjectArrangeRows";

/** `editor.html` line 2794. Its rows are drawn by `object_arrange_chrome.ts`'s `renderPositionGallery`, given it by
 *  `editor_shape_chrome.ts` as `elementOf(scope, "objectPositionMenu")`. */
export function ObjectPositionMenu() {
  const { t } = useT();
  return (
    <div ref={useElementRef("objectPositionMenu")} id="objectPositionMenu" className="context-menu object-position-menu" hidden role="menu" aria-label={t("ui.objectPosition.label")}>
      <PositionGalleryRows />
    </div>
  );
}
