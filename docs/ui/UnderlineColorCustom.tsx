// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

/** `editor.html` line 2784: the system color picker behind More colors, reached as `elementOf(scope, "underlineColorCustom")`. */
export function UnderlineColorCustom() {
  return <input ref={useElementRef<HTMLInputElement>("underlineColorCustom")} id="underlineColorCustom" type="color" defaultValue="#000000" className="visually-offscreen" tabIndex={-1} aria-hidden="true" />;
}
