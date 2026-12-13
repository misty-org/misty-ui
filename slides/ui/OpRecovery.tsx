// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function OpRecovery() {
  return (
    <div ref={useElementRef<HTMLDivElement>("op-recovery")} className="op-recovery" id="op-recovery" role="region" aria-label="Recovered presentations" hidden />
  );
}
