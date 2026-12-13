// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback, type ReactNode } from "react";
import { controlProps, ribbonFace, useControl } from "../src/control_state";
import { useT } from "../src/localize";
import { usePopoverTrigger } from "../src/popover_manager";
import { useElementRef } from "../src/scope";

/** The Home band's Line & paragraph spacing trigger (`editor.html`'s `#spacingBtn`): it opens `SpacingMenu`
 *  (`spacing_menu.ts`'s `lineSpacing` popover), its enablement and tooltip from what the reflect path writes. */
export function SpacingButton({ children }: { children?: ReactNode }) {
  const { t } = useT();
  const trigger = usePopoverTrigger("lineSpacing");
  const { state } = useControl<HTMLButtonElement>("popover:lineSpacing:button");
  const handOver = useElementRef<HTMLButtonElement>("spacingBtn");
  const triggerRef = trigger.ref;
  const ref = useCallback(
    (element: HTMLButtonElement | null) => {
      triggerRef(element);
      handOver(element);
    },
    [triggerRef, handOver],
  );
  const rendered = controlProps(state, { title: t("panelHome.lineAmpParagraphSpacing.title") });
  return (
    <button
      {...ribbonFace("#spacingBtn")}
      id="spacingBtn"
      type="button"
      className="fmt"
      aria-label={t("panelHome.lineParagraphSpacing.label")}
      aria-haspopup="menu"
      title={rendered.title}
      disabled={rendered.disabled}
      hidden={rendered.hidden}
      onMouseDown={trigger.onMouseDown}
      onClick={trigger.onClick}
      aria-expanded={trigger["aria-expanded"]}
      ref={ref}
    >
      {children}
    </button>
  );
}
