// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { controlProps, ribbonFace, useControl } from "../src/control_state";
import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";
import { ComparePanel } from "./ComparePanel";
import { EmojiDialog } from "./EmojiDialog";
import { OutlinePanel } from "./OutlinePanel";
import { PagesPanel } from "./PagesPanel";
import { ParagraphPropertiesPanel } from "./ParagraphPropertiesPanel";
import { SymbolDialog } from "./SymbolDialog";
import { TablePropertiesPanel } from "./TablePropertiesPanel";
import { ObjectInspector } from "./ObjectInspector";
import { VersionHistoryEntry, VersionPanel } from "./VersionPanel";
import { Viewport } from "./Viewport";
import { ChartPanel } from "./ChartPanel";
import { DockHandles } from "./DockHandles";
import { MentionLists } from "./MentionLists";
import { useBootInert } from "../src/engine_boot";

/** One of the rail's toggles: its pressed and enabled state from `controlSlice` once the module that owns it
 *  reflects it (the markup's own until then), and handed over as `elementOf(scope, id)`. */
function RailButton({ id, icon, titleKey, labelKey }: { id: string; icon: string; titleKey: string; labelKey: string }) {
  const { t } = useT();
  const control = useControl<HTMLButtonElement>(id);
  const handOver = useElementRef<HTMLButtonElement>(id);
  const controlRef = control.ref;
  const ref = useCallback(
    (element: HTMLButtonElement | null) => {
      controlRef(element);
      handOver(element);
    },
    [controlRef, handOver],
  );
  const title = t(titleKey);
  const shown = controlProps(control.state, { title });
  return (
    <button
      ref={ref}
      {...ribbonFace(`#${id}`)}
      id={id}
      type="button"
      className="rail-btn"
      title={shown.title}
      data-enabled-title={title}
      aria-label={t(labelKey)}
      aria-pressed={shown["aria-pressed"] ?? false}
      disabled={shown.disabled ?? true}
      hidden={shown.hidden}
    >
      <span className="ms" aria-hidden="true">
        {icon}
      </span>
    </button>
  );
}

/** `editor.html` line 4479. */
export function Workarea() {
  const bootInert = useBootInert();
  const { t } = useT();
  const workarea = useElementRef("workarea");
  return (
    <div ref={workarea} className="workarea">
      <nav className="rail" aria-label={t("ui.documentNavigation.label")} {...bootInert}>
        <RailButton id="railOutline" icon="toc" titleKey="ui.outline.title" labelKey="ui.outline.label" />
        <RailButton id="railPages" icon="auto_stories" titleKey="ui.pages.title" labelKey="ui.pages.label" />
        <RailButton id="railReview" icon="rate_review" titleKey="ui.commentsSuggestions.title" labelKey="ui.toggleCommentsSuggestions.label" />
        <VersionHistoryEntry id="railVersions" className="rail-btn" titleKey="ui.versionHistory.title" labelKey="ui.versionHistory.label" />
        <RailButton id="railCompare" icon="difference" titleKey="ui.compareDocuments.title" labelKey="ui.compareDocuments.label" />
      </nav>
      <OutlinePanel />
      <PagesPanel />
      <Viewport />
      <ComparePanel />
      <VersionPanel />
      <SymbolDialog />
      <EmojiDialog />
      <ParagraphPropertiesPanel />
      <TablePropertiesPanel />
      <ObjectInspector />
      <ChartPanel />
      <DockHandles />
      <MentionLists />
    </div>
  );
}
