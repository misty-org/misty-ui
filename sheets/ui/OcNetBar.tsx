// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function OcNetBar() {
  return (
    <div ref={useElementRef("oc-net-bar")} className="oc-recovery oc-net-bar" id="oc-net-bar" role="status" hidden />
  );
}
