// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function PrintSheet() {
  return (
    <div ref={useElementRef<HTMLDivElement>("print-sheet")} className="print-sheet" id="print-sheet" aria-hidden="true" />
  );
}
