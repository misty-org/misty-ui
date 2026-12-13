// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { viewingBannerSlice } from "../src/review_banners_wiring";
import { useEd, useElementRef, useSlice } from "../src/scope";

/** `editor.html` line 4418: the Viewing banner, from `viewingBannerSlice` (`review_banners_wiring.ts`). Its
 *  "Switch to editing" is withdrawn by `reflectReviewModeAccess` (`capabilities.ts`), which writes its `hidden`. */
export function ViewingBanner() {
  const { t } = useT();
  const ed = useEd();
  const shown = useSlice(viewingBannerSlice, (s) => s.shown);
  const reason = useSlice(viewingBannerSlice, (s) => s.reason);
  const editRef = useElementRef<HTMLButtonElement>("viewingBannerEdit");
  return (
    <div id="viewingBanner" className="suggesting-banner viewing-banner" role="status" hidden={!shown}>
      <span className="ms" aria-hidden="true">
        visibility
      </span>
      {" "}
      <span id="viewingBannerText">{reason || t("viewingBanner.viewingDocumentReadOnly")}</span>
      {" "}
      <button ref={editRef} id="viewingBannerEdit" type="button" onClick={() => ed?.setReviewMode("editing")}>
        {t("viewingBanner.switchEditing")}
      </button>
    </div>
  );
}
