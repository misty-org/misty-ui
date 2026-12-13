// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function TbOpen() {
  return (
    <input ref={useElementRef<HTMLInputElement>("tb-open")} id="tb-open" type="file" accept=".xlsx,.csv,.tsv,.psv" hidden />
  );
}
