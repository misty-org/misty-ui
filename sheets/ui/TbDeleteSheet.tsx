// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function TbDeleteSheet() {
  return (
    <button ref={useElementRef("tb-delete-sheet")} id="tb-delete-sheet" type="button" hidden>Delete sheet</button>
  );
}
