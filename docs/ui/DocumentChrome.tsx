// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { controlProps, useControl } from "../src/control_state";
import { useT } from "../src/localize";
import { useRibbonTabs } from "../src/ribbon_tabs_wiring";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { ribbonHooks, ribbonSlice } from "../src/editor_ribbon";
import { useBootInert } from "../src/engine_boot";

const MENUS = [
  { menu: "file", label: "appMenuBar.file" },
  { menu: "edit", label: "appMenuBar.edit" },
  { menu: "view", label: "appMenuBar.view" },
  { menu: "insert", label: "appMenuBar.insert" },
  { menu: "format", label: "appMenuBar.format" },
  { menu: "table", label: "appMenuBar.table" },
  { menu: "references", label: "documentChrome.references" },
  { menu: "review", label: "appMenuBar.review" },
] as const;

interface ContextualTab {
  tab: string;
  panel: string;
  label: string;
  title: string | null;
}

/** A contextual tab (Table, Chart, Header & Footer): disabled until its context, with the reason as its tooltip,
 *  both written by the reflect path through `reflectControl`. */
function ContextualRibbonTab({ id, entry, tab }: { id: string; entry: ContextualTab; tab: ReturnType<ReturnType<typeof useRibbonTabs>["tab"]> }) {
  const { t } = useT();
  const control = useControl<HTMLButtonElement>(id);
  const tabRef = tab.ref;
  const controlRef = control.ref;
  const ref = useCallback(
    (element: HTMLButtonElement | null) => {
      tabRef(element);
      controlRef(element);
    },
    [tabRef, controlRef],
  );
  const rendered = controlProps(control.state, { title: entry.title ? t(entry.title) : undefined });
  return (
    <button
      id={id}
      type="button"
      className="ribbon-tab ribbon-tab-contextual"
      data-tab={entry.tab}
      role="tab"
      aria-controls={entry.panel}
      aria-selected={tab["aria-selected"]}
      tabIndex={tab.tabIndex}
      onClick={tab.onClick}
      ref={ref}
      title={rendered.title}
      disabled={rendered.disabled ?? true}
    >
      {t(entry.label)}
    </button>
  );
}

/** `editor.html` line 179. */
export function DocumentChrome() {
  const bootInert = useBootInert();
  const { t } = useT();
  const ribbonTabs = useRibbonTabs();
  const chromeRef = useElementRef<HTMLDivElement>("documentChrome");
  const titleRef = useElementRef<HTMLInputElement>("docTitle");
  const menusButtonRef = useElementRef<HTMLButtonElement>("appMenusBtn");
  const menuBarRef = useElementRef<HTMLElement>("appMenuBar");
  const toggleRef = useElementRef<HTMLButtonElement>("ribbonViewToggle");
  const scope = useScope();
  const collapsed = useSlice(ribbonSlice, (state) => state.collapsed);
  const toggled = useSlice(ribbonSlice, (state) => state.toggled);
  return (
    <div ref={chromeRef} id="documentChrome" className="document-chrome" {...bootInert}>
      <div className="document-title-row">
        <input ref={titleRef} className="doc-title" id="docTitle" type="text" autoComplete="off" spellCheck="false" aria-label={t("documentChrome.documentName.label")} title={t("documentChrome.renameDocument.title")} />
      </div>
      {" "}
      <button ref={menusButtonRef} id="appMenusBtn" type="button" className="btn icon-only app-menus-button" title={t("documentChrome.applicationMenus.label")} aria-label={t("documentChrome.applicationMenus.label")} aria-expanded="false" aria-controls="appMenuBar">
        <span className="ms" aria-hidden="true">
          menu
        </span>
      </button>
      {" "}
      <nav ref={menuBarRef} id="appMenuBar" className="app-menu-bar" aria-label={t("documentChrome.applicationMenus.label")}>
        {MENUS.map((entry, at) => [
          at > 0 ? " " : null,
          <button key={entry.menu} type="button" className="app-menu-button" data-menu={entry.menu} aria-haspopup="menu" aria-controls="appMenuPopover" aria-expanded="false">
            {t(entry.label)}
          </button>,
        ])}
      </nav>
      {" "}
      <div className="ribbon-nav">
        <div className="ribbon-tabs" role="tablist" aria-label={t("documentChrome.ribbon.label")} onKeyDown={ribbonTabs.onKeyDown}>
          <button id="tabFile" type="button" className="ribbon-tab ribbon-tab-file" data-tab="file" role="tab" aria-controls="panelFile" {...ribbonTabs.tab("file")}>
            {t("documentChrome.file")}
          </button>
          {" "}
          <button id="tabHome" type="button" className="ribbon-tab" data-tab="home" role="tab" aria-controls="panelHome" {...ribbonTabs.tab("home")}>
            {t("documentChrome.home")}
          </button>
          {" "}
          <button id="tabInsert" type="button" className="ribbon-tab" data-tab="insert" role="tab" aria-controls="panelInsert" {...ribbonTabs.tab("insert")}>
            {t("documentChrome.insert")}
          </button>
          {" "}
          <button id="tabLayout" type="button" className="ribbon-tab" data-tab="layout" role="tab" aria-controls="panelLayout" {...ribbonTabs.tab("layout")}>
            {t("documentChrome.layout")}
          </button>
          {" "}
          <button id="tabReferences" type="button" className="ribbon-tab" data-tab="references" role="tab" aria-controls="panelReferences" {...ribbonTabs.tab("references")}>
            {t("documentChrome.references")}
          </button>
          {" "}
          <button id="tabReview" type="button" className="ribbon-tab" data-tab="review" role="tab" aria-controls="panelReview" {...ribbonTabs.tab("review")}>
            {t("documentChrome.review")}
          </button>
          {" "}
          <button id="tabView" type="button" className="ribbon-tab" data-tab="view" role="tab" aria-controls="panelView" {...ribbonTabs.tab("view")}>
            {t("documentChrome.view")}
          </button>
          {" "}
          <ContextualRibbonTab id="tabTable" entry={{ tab: "table", panel: "panelTable", label: "documentChrome.table", title: null }} tab={ribbonTabs.tab("table")} />
          {" "}
          <ContextualRibbonTab id="tabChart" entry={{ tab: "chart", panel: "panelChart", label: "documentChrome.chart", title: null }} tab={ribbonTabs.tab("chart")} />
          {" "}
          <ContextualRibbonTab id="tabHeaderFooter" entry={{ tab: "headerFooter", panel: "panelHeaderFooter", label: "documentChrome.headerFooter", title: "documentChrome.headerFooter.title" }} tab={ribbonTabs.tab("headerFooter")} />
        </div>
        {" "}
        <button
          ref={toggleRef}
          id="ribbonViewToggle"
          type="button"
          className="ribbon-view-toggle"
          title={collapsed ? "Expand the ribbon" : toggled ? "Collapse the ribbon (compact view)" : t("documentChrome.collapseRibbonCompactView.title")}
          aria-label={collapsed ? "Expand the ribbon" : toggled ? "Collapse the ribbon" : t("documentChrome.collapseRibbon.label")}
          aria-expanded={!collapsed}
          onClick={() => ribbonHooks(scope).toggleRibbonView()}
        >
          <span className="ms" aria-hidden="true">
            {collapsed ? "keyboard_arrow_down" : "keyboard_arrow_up"}
          </span>
        </button>
      </div>
    </div>
  );
}
