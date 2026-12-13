// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";

/** `editor.html` line 4412. Suggesting has no banner (`createReviewBanners`, `review_chrome.ts`), so it stays
 *  hidden; its button is wired by `editor_review_decisions.ts` through `elementOf(scope, "suggestingBannerEdit")`. */
export function SuggestingBanner() {
  const { t } = useT();
  return (
    <div ref={useElementRef("suggestingBanner")} id="suggestingBanner" className="suggesting-banner" role="status" hidden>
      <span className="ms" aria-hidden="true">
        rate_review
      </span>
      {" "}
      <span>{t("suggestingBanner.suggestingEditsAreTracked")}</span>
      {" "}
      <button ref={useElementRef<HTMLButtonElement>("suggestingBannerEdit")} id="suggestingBannerEdit" type="button">
        {t("suggestingBanner.switchEditing")}
      </button>
    </div>
  );
}
