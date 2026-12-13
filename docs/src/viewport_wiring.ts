// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, defineSlice, elementOf } from "./scope";

/** What the review live region says (`#reviewLiveRegion`). */
export const reviewLiveSlice = defineSlice("reviewLive", () => ({ text: "" }));

export function installViewportWiring() {
  const scope = currentScope();
  const reviewLiveRegion = elementOf<HTMLElement>(scope, "reviewLiveRegion");
  const pagesEl = elementOf<HTMLElement>(scope, "pages")!;
  /** The editable focus owner (docs/105 UX-001). `#pages` paints pixels and cannot
   *  own text input: a non-editable element raises no soft keyboard on touch and
   *  fires no `compositionstart/update/end`, so IME, dictation and platform text
   *  services were all unreachable — and the IME spec was green only because it
   *  dispatched synthetic composition events at `document`. This 1px transparent
   *  textarea takes focus instead and rides the caret. It is never a source of
   *  truth: the engine owns the text, keydown still does the inserting, and this
   *  element's value is cleared on every input so it can never accumulate. */
  const editorTextInputEl = elementOf<HTMLTextAreaElement>(scope, "editorTextInput");
  const viewportEl = elementOf<HTMLElement>(scope, "viewport")!;
  const reviewMarginCommentBtn = elementOf<HTMLButtonElement>(scope, "reviewMarginComment")!;

  // Concise polite announcements for review events (comment added, change
  // accepted/rejected, bulk decisions, filter/mode changes) to the review live
  // region (REVIEW-GAP-023). Re-announcing the same string still fires by briefly
  // clearing the node first, so repeated identical actions (e.g. two accepts) are
  // each spoken. Never moves focus.
  function announceReview(text: string) {
    if (!reviewLiveRegion || !text) return;
    reviewLiveSlice.set(scope, { text: "" });
    // A microtask gap makes assistive tech treat the new text as a fresh change.
    requestAnimationFrame(() => {
      reviewLiveSlice.set(scope, { text });
    });
  }

  return { reviewLiveRegion, pagesEl, editorTextInputEl, viewportEl, reviewMarginCommentBtn, announceReview };
}
