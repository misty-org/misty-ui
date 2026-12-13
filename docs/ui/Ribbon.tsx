// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { useControl } from "../src/control_state";
import { ribbonHooks, ribbonSlice } from "../src/editor_ribbon";
import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { PanelChart } from "./PanelChart";
import { PanelHeaderFooter } from "./PanelHeaderFooter";
import { PanelHome } from "./PanelHome";
import { PanelInsert } from "./PanelInsert";
import { PanelLayout } from "./PanelLayout";
import { PanelReferences } from "./PanelReferences";
import { PanelReview } from "./PanelReview";
import { PanelTable } from "./PanelTable";
import { PanelView } from "./PanelView";
import { RibbonOverflowMenu } from "./RibbonOverflowMenu";
import { useBootInert } from "../src/engine_boot";

/** `editor.html` line 778: the band, collapsed from `ribbonSlice`, and its "⋯" overflow button, whose `hidden` and
 *  `aria-expanded` the overflow pass writes through `reflectControl` (`editor_ribbon.ts`). */
export function Ribbon() {
  const bootInert = useBootInert();
  const { t } = useT();
  const scope = useScope();
  const collapsed = useSlice(ribbonSlice, (state) => state.collapsed);
  const body = useElementRef<HTMLDivElement>("ribbonBody");
  const overflow = useControl<HTMLButtonElement>("ribbonOverflowBtn");
  const overflowElement = useElementRef<HTMLButtonElement>("ribbonOverflowBtn");
  const controlRef = overflow.ref;
  const overflowRef = useCallback(
    (element: HTMLButtonElement | null) => {
      controlRef(element);
      overflowElement(element);
    },
    [controlRef, overflowElement],
  );
  return (
    <div className={collapsed ? "ribbon is-collapsed" : "ribbon"} {...bootInert}>
      <div ref={body} className="ribbon-body">
        <PanelHome />
        {" "}
        <PanelInsert />
        {" "}
        <PanelLayout />
        {" "}
        <PanelReferences />
        {" "}
        <PanelTable />
        {" "}
        <PanelChart />
        {" "}
        <PanelView />
        {" "}
        <PanelReview />
        {" "}
        <PanelHeaderFooter />
        {" "}
        <button
          ref={overflowRef}
          id="ribbonOverflowBtn"
          type="button"
          className="fmt ribbon-overflow-btn"
          title={t("ui.moreCommands.title")}
          aria-label={t("ui.moreCommands.label")}
          aria-haspopup="dialog"
          aria-controls="ribbonOverflowMenu"
          aria-expanded={overflow.state.expanded ?? false}
          hidden={overflow.state.hidden ?? true}
          onClick={() => ribbonHooks(scope).toggleOverflow()}
        >
          <span className="ms" aria-hidden="true">
            more_horiz
          </span>
        </button>
        {" "}
        <RibbonOverflowMenu />
      </div>
    </div>
  );
}
