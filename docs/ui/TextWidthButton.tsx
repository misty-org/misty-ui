// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { controlProps, ribbonFace, useControl } from "../src/control_state";
import { useT } from "../src/localize";
import { usePopoverTrigger } from "../src/popover_manager";
import { textWidthSlice } from "../src/reflow_chrome";
import { useElementRef, useSlice } from "../src/scope";

/** The View band's text width trigger (`#viewTextWidthBtn`): it opens `TextWidthMenu` (`reflow_chrome.ts`'s
 *  `textWidth` popover); its enablement and tooltip are what the reflect path writes, its label and name
 *  `textWidthSlice`'s. */
export function TextWidthButton() {
  const { t } = useT();
  const trigger = usePopoverTrigger("textWidth");
  const { state } = useControl<HTMLButtonElement>("popover:textWidth:button");
  const handOver = useElementRef<HTMLButtonElement>("viewTextWidthBtn");
  const label = useSlice(textWidthSlice, (s) => s.label);
  const ariaLabel = useSlice(textWidthSlice, (s) => s.ariaLabel);
  const triggerRef = trigger.ref;
  const ref = useCallback(
    (element: HTMLButtonElement | null) => {
      triggerRef(element);
      handOver(element);
    },
    [triggerRef, handOver],
  );
  const rendered = controlProps(state, { title: t("panelView.textWidth.title") });
  return (
    <button
      {...ribbonFace("#viewTextWidthBtn")}
      id="viewTextWidthBtn"
      type="button"
      className="fmt fmt-num"
      title={rendered.title}
      aria-label={ariaLabel ?? t("panelView.textWidth.label")}
      aria-haspopup="menu"
      aria-controls="textWidthMenu"
      aria-expanded={trigger["aria-expanded"]}
      disabled={rendered.disabled ?? true}
      hidden={rendered.hidden}
      onMouseDown={trigger.onMouseDown}
      onClick={trigger.onClick}
      ref={ref}
    >
      <span data-width-label="">{label ?? t("textWidth.wide.short")}</span>
    </button>
  );
}
