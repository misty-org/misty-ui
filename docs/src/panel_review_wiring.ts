// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, elementOf } from "./scope";

export function installPanelReviewWiring() {
  const scope = currentScope();
  const reviewTrackBtn = elementOf<HTMLButtonElement>(scope, "reviewTrackBtn")!;
  const reviewShowChangesBtn = elementOf<HTMLButtonElement>(scope, "reviewShowChangesBtn")!;
  const reviewPrevBtn = elementOf<HTMLButtonElement>(scope, "reviewPrevBtn")!;
  const reviewNextBtn = elementOf<HTMLButtonElement>(scope, "reviewNextBtn")!;
  const reviewAcceptBtn = elementOf<HTMLButtonElement>(scope, "reviewAcceptBtn")!;
  const reviewRejectBtn = elementOf<HTMLButtonElement>(scope, "reviewRejectBtn")!;
  const reviewAcceptAllBtn = elementOf<HTMLButtonElement>(scope, "reviewAcceptAllBtn")!;
  const reviewRejectAllBtn = elementOf<HTMLButtonElement>(scope, "reviewRejectAllBtn")!;
  const reviewCommentBtn = elementOf<HTMLButtonElement>(scope, "reviewCommentBtn")!;
  const reviewResolveBtn = elementOf<HTMLButtonElement>(scope, "reviewResolveBtn")!;
  const reviewDeleteBtn = elementOf<HTMLButtonElement>(scope, "reviewDeleteBtn")!;
  const reviewPanelBtn = elementOf<HTMLButtonElement>(scope, "reviewPanelBtn")!;
  const reviewSpellCheckBtn = elementOf<HTMLButtonElement>(scope, "reviewSpellCheckBtn")!;
  const reviewGrammarCheckBtn = elementOf<HTMLButtonElement>(scope, "reviewGrammarCheckBtn")!;
  const reviewSmartQuotesBtn = elementOf<HTMLButtonElement>(scope, "reviewSmartQuotesBtn")!;
  const reviewProofLanguagesBtn = elementOf<HTMLButtonElement>(scope, "reviewProofLanguagesBtn")!;
  return {
    reviewTrackBtn, reviewShowChangesBtn, reviewPrevBtn, reviewNextBtn, reviewAcceptBtn, reviewRejectBtn,
    reviewAcceptAllBtn, reviewRejectAllBtn, reviewCommentBtn, reviewResolveBtn, reviewDeleteBtn, reviewPanelBtn,
    reviewSpellCheckBtn, reviewGrammarCheckBtn, reviewSmartQuotesBtn, reviewProofLanguagesBtn,
  };
}
