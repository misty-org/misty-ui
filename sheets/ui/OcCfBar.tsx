// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function OcCfBar() {
  return (
    <div ref={useElementRef("oc-cf-bar")} className="oc-recovery oc-macro-bar" id="oc-cf-bar" role="status" hidden />
  );
}
