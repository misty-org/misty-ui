// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function SheetsCfBar() {
  return (
    <div ref={useElementRef("misty-sheets-cf-bar")} className="misty-sheets-recovery misty-sheets-macro-bar" id="misty-sheets-cf-bar" role="status" hidden />
  );
}
