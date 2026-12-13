// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, elementOf } from "./scope";

export function installReviewSidebarWiring() {
  const scope = currentScope();
  const reviewClose = elementOf<HTMLButtonElement>(scope, "reviewClose")!;
  const reviewFilters = ["reviewFilterOpen", "reviewFilterResolved", "reviewFilterAll"]
    .map((name) => elementOf<HTMLButtonElement>(scope, name))
    .filter((button): button is HTMLButtonElement => button !== null);
  const reviewPrevious = elementOf<HTMLButtonElement>(scope, "reviewPrevious")!;
  const reviewNext = elementOf<HTMLButtonElement>(scope, "reviewNext")!;
  const reviewAcceptAll = elementOf<HTMLButtonElement>(scope, "reviewAcceptAll")!;
  const reviewRejectAll = elementOf<HTMLButtonElement>(scope, "reviewRejectAll")!;
  const reviewBulkActions = elementOf<HTMLElement>(scope, "reviewBulkActions")!;
  const reviewSidebar = elementOf<HTMLElement>(scope, "reviewSidebar")!;
  const reviewSidebarBody = elementOf<HTMLElement>(scope, "reviewSidebarBody")!;
  const reviewSidebarHeader = elementOf<HTMLElement>(scope, "reviewSidebarHeader")!;
  return {
    reviewClose, reviewFilters, reviewPrevious, reviewNext, reviewAcceptAll, reviewRejectAll, reviewBulkActions,
    reviewSidebar, reviewSidebarBody, reviewSidebarHeader,
  };
}
