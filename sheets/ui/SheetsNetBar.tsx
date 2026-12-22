// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function SheetsNetBar() {
  return (
    <div ref={useElementRef("misty-sheets-net-bar")} className="misty-sheets-recovery misty-sheets-net-bar" id="misty-sheets-net-bar" role="status" hidden />
  );
}
