// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, elementOf } from "./scope";

export function installWorkareaWiring() {
  const scope = currentScope();
  const railOutline = elementOf<HTMLButtonElement>(scope, "railOutline")!;
  const railPages = elementOf<HTMLButtonElement>(scope, "railPages")!;
  const railReview = elementOf<HTMLButtonElement>(scope, "railReview")!;
  return {
    railOutline, railPages, railReview,
  };
}
