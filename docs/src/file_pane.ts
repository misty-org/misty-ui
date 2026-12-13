// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { t } from "./i18n";
import {
  SKIP_ROW,
  categoryRow,
  clearFileDetail,
  renderExportPane,
  renderFilePageInfo,
  renderTemplatePane,
} from "./command_menu";
import type { CategoryRowView, FileTemplate, MenuCommand, TemplateThumbnail } from "./command_menu";
import { commit, currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";

// The File page's content pane.
//
// ONLYOFFICE's File page is a rail plus a pane, and the pane is never empty:
// `FileMenu.js:390` opens it on `saveas` when the document can be downloaded
// and on `info` otherwise. Ours had a rail and three quarters of a blank
// window. This is the pane.
//
// It takes its collaborators rather than reaching for them, so which pane is
// showing and what each one renders can be tested without an engine or a
// document behind it.

/** Per document: which pane the File page is showing (`filePane`), where the
 *  relocated panel came from (`settingsHome`), the dialog attributes it had
 *  (`paneRoles`), and how the page re-renders itself (`onPaneChange`). */
const filePaneLocal = defineLocal("filePane", () => ({
  /** Which pane the File page is showing. `export` by default, because that is
   *  the one ONLYOFFICE opens on whenever the document can be downloaded
   *  (`FileMenu.js:390`: `canDownload ? 'saveas' : 'info'`), and ours always can. */
  filePane: "export",
  /** Where the relocated panel came from, so closing the page puts it back. */
  settingsHome: null as { panel: HTMLElement; parent: HTMLElement | null; next: ChildNode | null } | null,
  /** The dialog attributes a borrowed panel had before the pane took it over. */
  paneRoles: null as {
    role: string | null;
    modal: string | null;
    labelledBy: string | null;
    label: string | null;
  } | null,
  /** How the page re-renders itself after `showSettingsPane`. */
  onPaneChange: null as (() => void) | null,
}));

/** The header `#filePageDetail` shows over a borrowed panel, or null while the pane is Export or New. */
export const filePaneSlice = defineSlice("filePane", () => ({
  pane: null as { label: string; blurb: string } | null,
}));

/** The File page's content pane.
 *
 *  ONLYOFFICE's page is a rail plus a pane and the pane is never empty; ours
 *  had a rail and three quarters of a blank window. The rail's category rows
 *  choose what shows here.
 */
export interface FileExportRow {
  id: string;
  format: string;
  icon?: string;
}

export interface FilePaneDeps {
  menuRegistry: () => Map<string, MenuCommand>;
  exportRows: readonly FileExportRow[];
  formatInfoOf: (format: string) => { label: string } & Record<string, unknown>;
  closeFilePage: () => void;
  prepare?: (paneId: string) => void;
  templates?: readonly FileTemplate[] | null;
  onTemplate: (id: string) => void;
  templateThumbnailFor?: (id: string) => TemplateThumbnail | null | undefined;
}

export function renderFilePane(deps: FilePaneDeps, scope: DocsScope = currentScope()): void {
  const {
    menuRegistry,
    exportRows,
    formatInfoOf,
    closeFilePage,
    prepare,
    templates,
    onTemplate,
    templateThumbnailFor,
  } = deps;
  const host = elementOf(scope, "filePageDetail");
  if (!host) return;
  const { filePane } = filePaneLocal(scope);
  // ALWAYS return whatever panel is currently borrowed, before anything else
  // writes into the pane. Without this, switching from one panel pane straight
  // to another — Document properties to Settings, say — left the first still
  // parented here when `replaceChildren` ran, and `replaceChildren` does not
  // move a node out, it DROPS it: the settings form vanished from the document
  // permanently and every later attempt to show it found nothing. Releasing
  // and immediately re-borrowing the same panel is harmless, which is why this
  // is unconditional rather than a comparison that has to stay correct.
  releaseSettingsPanel(scope);
  if (filePane === "new") {
    leavePanelPane(scope);
    return renderTemplatePane(scope, templates, onTemplate, templateThumbnailFor);
  }
  const panelPane = PANE_BY_ID[filePane];
  if (panelPane) {
    // Every one of these panels fills itself when its DIALOG opens — the
    // shortcuts reference is built on open, the properties form is loaded from
    // the document on open, the About version is stamped on open. Shown as a
    // pane none of that ran, so the shortcuts pane came up empty and the
    // properties pane would have shown the previous document's values. The
    // host passes the same preparation in, so a pane and a dialog show the
    // same thing.
    // Placed FIRST, prepared second: `showPanelInFilePane` moves the panel
    // element into the pane, and moving a node blurs whatever inside it had
    // the keyboard — so a `prepare` that focuses (the command pane's search
    // field) has to run after the move, not before it.
    showPanelInFilePane(scope, host, panelPane, {
      label: paneLabel(panelPane.id),
      blurb: paneBlurb(panelPane.id),
    });
    prepare?.(panelPane.id);
    return;
  }
  const registry = menuRegistry();
  leavePanelPane(scope);
  renderExportPane(
    scope,
    exportRows.map((row) => {
      const command = registry.get(row.id);
      const enabled = command?.enabled !== false;
      return {
        ...formatInfoOf(row.format),
        id: row.id,
        icon: row.icon,
        enabled,
        // `disabledReason`, which is the field a command descriptor carries. This
        // read `.reason`, which no descriptor has, so the RTF tile — disabled
        // because this build has no RTF writer — greyed out saying nothing while
        // its palette row gave the reason. Only when DISABLED: every export row
        // carries a reason for the day it is unavailable, and an enabled PDF tile
        // titled "This build cannot write PDF" would be a lie.
        reason: enabled ? undefined : command?.disabledReason,
      };
    }),
    (format) => {
      closeFilePage();
      registry.get(format.id)?.run();
    },
  );
}

/** The File rows that become PANES instead of opening a dialog over the page.
 *
 *  The owner's rule, in their words: "basically in this view replace dialogs
 *  with this space". It is also ONLYOFFICE's — their File page has no dialogs
 *  at all; Advanced Settings, document Info and Help are panes
 *  (`FileMenu.js:412-415`). A modal over a full-window page is two layers of
 *  chrome between a person and the document they came for, and the Settings
 *  one was taller than the window, so scrolling it scrolled the page behind.
 *
 *  Keyed by the command the rail row would otherwise run, so a row and its
 *  pane cannot drift apart. `panel` is the element MOVED into the pane and put
 *  back on close — one form in the document, never a copy.
 *
 *  The English lives in `en_strings.mjs` and is read through `t()` at RENDER
 *  time, not captured here: this page is the one full-window surface in the
 *  product and it built its row names in script, so all eighteen languages saw
 *  English on it. Reading at render also means a locale change repaints into
 *  the new language without the registry being rebuilt. */
export interface PanelPane {
  id: string;
  panel: string | null;
  modal?: string;
}

export const PANEL_PANES: Readonly<Record<string, PanelPane>> = Object.freeze({
  "view.settings": { id: "settings", panel: "settingsPanel", modal: "settings" },
  "file.properties": { id: "properties", panel: "propertiesPanel" },
  // Page setup was the last File row that still raised a modal OVER the page —
  // the owner's report, and the same defect UX-026 closed for the other five.
  // It is the tallest of them, so it was also the worst offender: a dialog
  // taller than the window, over a full-window page, with its own scrollbar.
  "layout.pageSetup": { id: "pageSetup", panel: "pageSetupMenu" },
  "help.shortcuts": { id: "shortcuts", panel: "shortcutsDialog" },
  "help.about": { id: "about", panel: "aboutDialog", modal: "about" },
  "file.new": { id: "new", panel: null },
  "help.commands": { id: "commands", panel: "cmdPalette", modal: "cmdPalette" },
});

/** Each pane's text, as LITERAL `t()` calls.
 *
 *  Spelled out rather than built as `t(`filePane.${id}.label`)`, which reads
 *  better and does not work: `build-locale.mjs` extracts keys by reading the
 *  call sites, so an interpolated key is invisible to it — it reported
 *  "2 called but undeclared: filePane.${id}.label" and the locale coverage test
 *  failed. A key a tool cannot see is a key no translator is ever shown.
 *
 *  `new` and `export` carry no blurb: their panes explain themselves with a
 *  template gallery and a format grid. */
const PANE_TEXT: Readonly<Record<string, () => { label: string; blurb: string }>> = Object.freeze({
  export: () => ({ label: t("filePane.export.label"), blurb: "" }),
  new: () => ({ label: t("filePane.new.label"), blurb: "" }),
  settings: () => ({ label: t("filePane.settings.label"), blurb: t("filePane.settings.blurb") }),
  properties: () => ({ label: t("filePane.properties.label"), blurb: t("filePane.properties.blurb") }),
  pageSetup: () => ({ label: t("filePane.pageSetup.label"), blurb: t("filePane.pageSetup.blurb") }),
  shortcuts: () => ({ label: t("filePane.shortcuts.label"), blurb: t("filePane.shortcuts.blurb") }),
  about: () => ({ label: t("filePane.about.label"), blurb: t("filePane.about.blurb") }),
  commands: () => ({ label: t("filePane.commands.label"), blurb: t("filePane.commands.blurb") }),
});

/** A pane's row name, in the reader's language. */
export const paneLabel = (id: string): string => PANE_TEXT[id]?.().label ?? "";

/** A pane's one-line description, or "" when it has none. */
export const paneBlurb = (id: string): string => PANE_TEXT[id]?.().blurb ?? "";

const PANE_BY_ID: Record<string, PanelPane & { panel: string }> = Object.fromEntries(
  Object.values(PANEL_PANES)
    .filter((pane): pane is PanelPane & { panel: string } => Boolean(pane.panel))
    .map((pane) => [pane.id, pane]),
);

/** A panel, shown IN the page rather than as a dialog over it.
 *
 *  The owner's report: the dialog is taller than the window and scrolling it
 *  scrolls the whole page behind it. ONLYOFFICE has no settings dialog at all —
 *  Advanced Settings is a File-page pane (`FileMenu.js:412`). The panel element
 *  is MOVED here rather than duplicated, and put back when the page closes, so
 *  there is still exactly one settings form in the document. */
function showPanelInFilePane(
  scope: DocsScope,
  host: HTMLElement,
  pane: PanelPane & { panel: string },
  { label, blurb }: { label?: string; blurb?: string } = {},
): void {
  const local = filePaneLocal(scope);
  const panel = elementOf(scope, pane.panel) ?? (pane.modal ? elementOf(scope, `modal:${pane.modal}`) : null);
  if (!panel) return;
  if (!local.settingsHome) {
    local.settingsHome = { panel, parent: panel.parentElement, next: panel.nextSibling };
  }
  panel.hidden = false;
  panel.classList.add("panel-in-page");
  // Borrowed, it is a section of a page, not a modal dialog: a `role="dialog"`
  // with `aria-modal` inside the page would tell a screen reader the rest of
  // the window is unavailable, and its own `aria-labelledby` points at the
  // title the pane hides. The pane's heading becomes the accessible name.
  if (!local.paneRoles) {
    local.paneRoles = {
      role: panel.getAttribute("role"),
      modal: panel.getAttribute("aria-modal"),
      labelledBy: panel.getAttribute("aria-labelledby"),
      label: panel.getAttribute("aria-label"),
    };
  }
  panel.setAttribute("role", "group");
  panel.removeAttribute("aria-modal");
  panel.removeAttribute("aria-label");
  panel.setAttribute("aria-labelledby", FILE_PANE_HEADING_ID);
  // The pane's own header, not the panel's. Every pane — Export, New, and each
  // borrowed panel — opens with the same title and the same measure beneath
  // it, so the right side reads as one surface instead of four dialogs that
  // happen to be parked in the same place.
  if (!filePaneSlice.get(scope).pane) clearFileDetail(scope);
  commit(() => filePaneSlice.set(scope, { pane: { label: label ?? "", blurb: blurb ?? "" } }));
  elementOf(scope, "filePaneBody")?.appendChild(panel);
}

/** Takes the pane's own header away before the Export or New pane is written into `#filePageDetail`. */
function leavePanelPane(scope: DocsScope): void {
  if (filePaneSlice.get(scope).pane) commit(() => filePaneSlice.set(scope, { pane: null }));
}

/** The pane heading a borrowed panel is named by while it is in the page. */
export const FILE_PANE_HEADING_ID = "filePaneHeading";

/** Returns the settings panel to its own place in the document. */
export function releaseSettingsPanel(scope: DocsScope = currentScope()) {
  const local = filePaneLocal(scope);
  const settingsHome = local.settingsHome;
  if (!settingsHome) return;
  const panel = settingsHome.panel;
  if (!panel) return;
  panel.classList.remove("panel-in-page");
  panel.hidden = true;
  const paneRoles = local.paneRoles;
  if (paneRoles) {
    const restore = (name: string, value: string | null) =>
      value === null ? panel.removeAttribute(name) : panel.setAttribute(name, value);
    restore("role", paneRoles.role);
    restore("aria-modal", paneRoles.modal);
    restore("aria-labelledby", paneRoles.labelledBy);
    restore("aria-label", paneRoles.label);
    local.paneRoles = null;
  }
  settingsHome.parent?.insertBefore(panel, settingsHome.next);
  local.settingsHome = null;
}


/** Selects the Settings pane IF the File page is the surface on screen.
 *
 *  The Settings dialog and the Settings pane are the same element, and while
 *  the page is open that element is parented inside it — so every route to
 *  "show me Settings" has to ask this first, or it raises a half-dialog out of
 *  a pane. Returns whether it handled it. */
export function showSettingsPane(scope: DocsScope = currentScope()): boolean {
  if (!scope.body.classList.contains("file-page-open")) return false;
  setFilePane("settings", scope);
  filePaneLocal(scope).onPaneChange?.();
  return true;
}

/** How the page re-renders itself after `showSettingsPane`. */
export function setPaneRenderer(render: (() => void) | null, scope: DocsScope = currentScope()): void {
  filePaneLocal(scope).onPaneChange = render;
}

/** Which pane is showing, and how to change it. */
export function currentFilePane(scope: DocsScope = currentScope()): string {
  return filePaneLocal(scope).filePane;
}

export function setFilePane(next: string, scope: DocsScope = currentScope()): void {
  filePaneLocal(scope).filePane = next;
}

/** The rail row for one File command, when the page renders that command as a
 *  PANE instead of as a row that runs.
 *
 *  Positional, not appended: the row stands exactly where the command it
 *  replaces stood, so the page and the compact chrome's File dropdown list the
 *  same things in the same order. Export is the one row that speaks for
 *  several commands — ONLYOFFICE's shape, one `Save as` opening a pane of
 *  format tiles rather than six rows in the rail — so it claims the first
 *  export id in its section and skips the rest.
 */
export function fileCategoryRowFor(
  id: string,
  ids: readonly string[] | null | undefined,
  { itemClass, onSelect }: { itemClass: string; onSelect: (id: string) => void },
  scope: DocsScope = currentScope(),
): CategoryRowView | typeof SKIP_ROW | null {
  const { filePane } = filePaneLocal(scope);
  if (id.startsWith("file.export.")) {
    const formats = (ids ?? []).filter((candidate) => candidate.startsWith("file.export."));
    if (id !== formats[0]) return SKIP_ROW;
    return categoryRow({
      id: "export",
      label: paneLabel("export"),
      itemClass,
      selected: filePane === "export",
      onSelect,
      covers: formats,
    });
  }
  const pane = PANEL_PANES[id];
  if (!pane) return null;
  return categoryRow({
    id: pane.id,
    label: paneLabel(pane.id),
    itemClass,
    selected: filePane === pane.id,
    onSelect,
    covers: [id],
  });
}
