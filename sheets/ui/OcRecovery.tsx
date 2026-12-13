// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function OcRecovery() {
  return (
    <div ref={useElementRef("oc-recovery")} className="oc-recovery" id="oc-recovery" role="status" hidden />
  );
}
