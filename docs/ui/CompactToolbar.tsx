// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { controlProps, useControl } from "../src/control_state";
import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";
import { useBootInert } from "../src/engine_boot";

/** `editor.html` line 775: the compact toolbar, shown while the chrome is compact (`editor_chrome_modes.ts`). Its
 *  groups are built in it by `compact_toolbar.ts`. */
export function CompactToolbar() {
  const bootInert = useBootInert();
  const { t } = useT();
  const control = useControl<HTMLDivElement>("compactToolbar");
  const element = useElementRef<HTMLDivElement>("compactToolbar");
  const controlRef = control.ref;
  const ref = useCallback(
    (node: HTMLDivElement | null) => {
      controlRef(node);
      element(node);
    },
    [controlRef, element],
  );
  const hidden = controlProps(control.state).hidden;
  return (
    <div
      ref={ref}
      className="compact-toolbar"
      id="compactToolbar"
      role="toolbar"
      {...bootInert}
      aria-label={t("ui.formattingToolbar.label")}
      aria-controls="pages"
      hidden={hidden ?? true}
    />
  );
}
