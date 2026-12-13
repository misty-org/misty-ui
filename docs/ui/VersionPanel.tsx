// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { controlProps, ribbonFace, runCommand, useControl } from "../src/control_state";
import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { versionPanelActions, versionPanelSlice } from "../src/version_panel";
import { MenuRows, menuNoteId } from "./kit/MenuRows";
import { VersionSharedSection } from "./VersionSharedSection";

/** `editor.html` line 4681: View ▸ Version history, from `versionPanelSlice` (`version_panel.ts`). The two grids'
 *  rows are `version_rows.ts`'s and the shared section's parts `version_shared_part.ts`'s. */
export function VersionPanel() {
  const { t } = useT();
  const scope = useScope();
  const actions = () => versionPanelActions(scope).actions;
  const open = useSlice(versionPanelSlice, (s) => s.open);
  const namedOnly = useSlice(versionPanelSlice, (s) => s.namedOnly);
  const note = useSlice(versionPanelSlice, (s) => s.note);
  const summary = useSlice(versionPanelSlice, (s) => s.summary);
  const detail = useSlice(versionPanelSlice, (s) => s.detail);
  const policy = useSlice(versionPanelSlice, (s) => s.policy);
  const clearDisabled = useSlice(versionPanelSlice, (s) => s.clearDisabled);
  const clearTitle = useSlice(versionPanelSlice, (s) => s.clearTitle);
  const panelRef = useElementRef<HTMLElement>("versionPanel");
  const bodyRef = useElementRef<HTMLDivElement>("versionPanelBody");
  return (
    <aside ref={panelRef} id="versionPanel" className="side-panel version-panel" hidden={!open} aria-labelledby="versionPanelTitle">
      <div className="panel-head">
        <span id="versionPanelTitle" className="panel-title">
          {t("versionPanel.versionHistory")}
        </span>
        <button id="versionPanelClose" type="button" className="panel-close" title={t("versionPanel.close.title")} aria-label={t("versionPanel.closeVersionHistory.label")} onClick={() => actions()?.close()}>
          <span className="ms" aria-hidden="true">
            close
          </span>
        </button>
      </div>
      <div className="version-filter">
        <label className="version-filter-label">
          <input id="versionNamedOnly" type="checkbox" checked={namedOnly} onChange={(e) => actions()?.namedOnly(e.currentTarget.checked)} />
          <span>{t("versionPanel.onlyNamedVersions")}</span>
        </label>
      </div>
      <VersionSharedSection onGridKey={(e) => actions()?.gridKey(e)} onMore={() => actions()?.more()} onSave={() => actions()?.saveShared()} />
      <div ref={bodyRef} id="versionPanelBody" className="panel-body version-list" role="grid" tabIndex={0} aria-label={t("versionPanel.versionsOfThisDocument.label")} onKeyDown={(e) => actions()?.gridKey(e.nativeEvent)} />
      <div className="version-foot">
        <p id="versionPanelNote" className="version-foot-line version-foot-muted" aria-live="polite" hidden={!note}>
          {note}
        </p>
        <p id="versionPanelSummary" className="version-foot-line">
          {summary}
        </p>
        <p id="versionPanelDetail" className="version-foot-line version-foot-muted">
          {detail}
        </p>
        <p id="versionPanelPolicy" className="version-foot-note">
          {policy}
        </p>
        <button id="versionClearBtn" type="button" className="dialog-button" disabled={clearDisabled} title={clearTitle ?? undefined} onClick={() => actions()?.clear()}>
          {t("versionPanel.clearVersionHistory")}
        </button>
      </div>
    </aside>
  );
}

/** The one menu element, made once and reused: a menu per row would be one
 *  detached popup per version in the timeline. A row's ⋮ opens it, from `versionPanelSlice.rowMenu`. */
export function VersionRowMenu() {
  const scope = useScope();
  const menu = useSlice(versionPanelSlice, (s) => s.rowMenu);
  const ref = useElementRef<HTMLDivElement>("versionRowMenu");
  const style = !menu || menu.left === null || menu.top === null ? undefined : { left: `${menu.left}px`, top: `${menu.top}px` };
  const actions = versionPanelActions(scope).actions;
  return (
    <div
      ref={ref}
      id="versionRowMenu"
      className="context-menu version-row-menu"
      hidden={!menu}
      role="menu"
      aria-label={menu?.label}
      aria-describedby={menu ? menuNoteId(menu.entries, 0) : undefined}
      style={style}
      onKeyDown={(e) => versionPanelActions(scope).actions?.rowMenuKey(e.nativeEvent)}
    >
      {menu ? <MenuRows entries={menu.entries} depth={0} index={menu.index} openIndex={-1} hooks={actions?.menuHooks ?? null} /> : null}
    </div>
  );
}

/** One of the two durable Version history toggles (the View band's `#viewVersionsBtn`, the rail's
 *  `#railVersions`): pressed and disabled with its reason as `version_panel.ts` reflects them. */
export function VersionHistoryEntry({ id, className, titleKey, labelKey }: { id: "viewVersionsBtn" | "railVersions"; className: string; titleKey: string; labelKey: string }) {
  const { t } = useT();
  const scope = useScope();
  const { ref, state } = useControl<HTMLButtonElement>(id);
  return (
    <button
      ref={ref}
      id={id}
      type="button"
      className={className}
      {...ribbonFace(`#${id}`)}
      aria-label={t(labelKey)}
      {...controlProps(state, { title: t(titleKey) })}
      aria-pressed={state.pressed ?? false}
      disabled={state.disabled ?? true}
      onClick={(e) => runCommand("file.versionHistory", e.currentTarget, e.nativeEvent, scope)}
    >
      <span className="ms" aria-hidden="true">
        history
      </span>
    </button>
  );
}
