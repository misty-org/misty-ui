// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { createReviewBanners } from "./review_chrome";
import { currentScope, defineSlice, elementOf } from "./scope";

/** What the Viewing banner renders: whether it shows, and the read-only reason it states ("" for its own words). */
export const viewingBannerSlice = defineSlice("viewingBanner", () => ({ shown: false, reason: "" }));

export function installReviewBannersWiring() {
  const scope = currentScope();
  const suggestingBanner = elementOf<HTMLElement>(scope, "suggestingBanner")!;
  const suggestingBannerEdit = elementOf<HTMLButtonElement>(scope, "suggestingBannerEdit")!;
  const viewingBannerEdit = elementOf<HTMLButtonElement>(scope, "viewingBannerEdit");
  const reflectSuggesting = createReviewBanners({ suggesting: null, viewing: null, viewingText: null });
  const reflectReviewBanners = (mode: string, readOnlyReason: string | null) => {
    reflectSuggesting(mode, readOnlyReason ?? "");
    viewingBannerSlice.set(scope, { shown: mode === "viewing", reason: readOnlyReason || "" });
  };
  return { suggestingBanner, suggestingBannerEdit, viewingBannerEdit, reflectReviewBanners };
}
