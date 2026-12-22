// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function SlidesRecovery() {
  return (
    <div ref={useElementRef<HTMLDivElement>("misty-slides-recovery")} className="misty-slides-recovery" id="misty-slides-recovery" role="region" aria-label="Recovered presentations" hidden />
  );
}
