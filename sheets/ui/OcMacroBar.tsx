// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function OcMacroBar() {
  return (
    <div ref={useElementRef("oc-macro-bar")} className="oc-recovery oc-macro-bar" id="oc-macro-bar" role="status" hidden />
  );
}
