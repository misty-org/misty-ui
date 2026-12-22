// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function SheetsMacroBar() {
  return (
    <div ref={useElementRef("misty-sheets-macro-bar")} className="misty-sheets-recovery misty-sheets-macro-bar" id="misty-sheets-macro-bar" role="status" hidden />
  );
}
