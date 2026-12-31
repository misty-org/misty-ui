// SPDX-License-Identifier: Apache-2.0

import { defineSlice, maybeCurrentScope, type DocsScope } from "./scope";

export type DocsPanelId =
  | "outline"
  | "pages"
  | "review"
  | "versions"
  | "compare"
  | "paragraph"
  | "table"
  | "object"
  | "chart"
  | "properties"
  | "settings"
  | "find";

export interface DocsContextMenuItem {
  kind?: "item" | "separator" | "label";
  label?: string;
  shortcut?: string;
  checked?: boolean;
  disabled?: boolean;
  danger?: boolean;
  onSelect?: () => void;
  children?: DocsContextMenuItem[];
}

export interface DocsToolbarFormatState {
  hasDoc: boolean;
  hasSelection: boolean;
  hasRange: boolean;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  superscript: boolean;
  subscript: boolean;
  font: string;
  size: string;
  align: string;
  color: string;
  highlight: string;
  listKind: string;
  styleName: string;
  canUndo: boolean;
  canRedo: boolean;
  inTable: boolean;
  hasObject: boolean;
  objectKind: string;
  inHeaderFooter: boolean;
  tracking: boolean;
  showingChanges: boolean;
  painterActive: boolean;
  formattingMarks: boolean;
  darkDoc: boolean;
  multiPage: boolean;
}

export type DocsModalState =
  | {
      kind: "confirm";
      title: string;
      message: string;
      confirmLabel: string;
      cancelLabel: string;
      note?: string;
      danger?: boolean;
      onResolve: (ok: boolean) => void;
    }
  | {
      kind: "prompt";
      title: string;
      label: string;
      initial: string;
      confirmLabel: string;
      onResolve: (value: string | null) => void;
    }
  | { kind: "about" }
  | { kind: "shortcuts" }
  | { kind: "wordCount" }
  | { kind: "link"; initialText?: string; initialHref?: string; initialTooltip?: string }
  | { kind: "bookmark" }
  | { kind: "field" }
  | { kind: "symbol" }
  | { kind: "emoji" }
  | { kind: "toc" }
  | { kind: "caption" }
  | { kind: "crossRef" }
  | { kind: "dropCap" }
  | { kind: "tabStops" }
  | { kind: "watermark" }
  | { kind: "pageBorders" }
  | { kind: "pageSetup"; tab?: string }
  | { kind: "headerFooter" }
  | { kind: "noteSettings" }
  | { kind: "convertNotes" }
  | { kind: "restrictEditing" }
  | { kind: "fontAdvanced" }
  | { kind: "tableInsert" }
  | { kind: "textToTable" }
  | { kind: "tableToText" }
  | { kind: "tableInsertCells" }
  | { kind: "tableDeleteCells" }
  | { kind: "tableBorders" }
  | { kind: "tablePosition" }
  | { kind: "splitCell" }
  | { kind: "altText" }
  | { kind: "objectLayout" }
  | { kind: "shapeShadow" }
  | { kind: "pictureUrl" }
  | { kind: "proofLanguages" }
  | { kind: "textLanguage" }
  | { kind: "dictionary" }
  | { kind: "autocorrect" }
  | { kind: "a11yCheck" }
  | { kind: "compatFindings" }
  | { kind: "controlProps" }
  | { kind: "controlFill" }
  | { kind: "formRoles" }
  | { kind: "chartData" };

export interface DocsUiState {
  syncTick: number;
  docName: string;
  docState: string;
  dirty: boolean;
  reviewMode: "editing" | "suggesting" | "viewing";
  readOnlyReason: string;
  compatChip: { text: string; title: string } | null;

  statusText: string;
  statusKind: "normal" | "error" | "warn";
  pageLabel: string;
  wordCountText: string;
  langLabel: string;
  zoomPct: number;
  zoomMode: string;
  accessBadge: { level: string; source: string } | null;

  fmt: DocsToolbarFormatState;

  commandPaletteOpen: boolean;
  contextMenu: { x: number; y: number; items: DocsContextMenuItem[] } | null;
  selToolbar: { x: number; y: number; visible: boolean } | null;
  linkChip: { x: number; y: number; href: string; label: string } | null;
  pasteOptions: { x: number; y: number; onPick: (mode: string) => void } | null;
  toast: { text: string; kind?: string } | null;
  undoSnackbar: { text: string; onUndo: () => void } | null;
  draftRecovery: { count: number; label: string; onRestore: () => void; onDiscard: () => void } | null;
  versionPreview: { label: string; onRestore: () => void; onExit: () => void } | null;

  activePanel: DocsPanelId | null;
  panelTick: number;
  modal: DocsModalState | null;
}

const DEFAULT_FMT: DocsToolbarFormatState = {
  hasDoc: false,
  hasSelection: false,
  hasRange: false,
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  superscript: false,
  subscript: false,
  font: "",
  size: "",
  align: "left",
  color: "",
  highlight: "",
  listKind: "",
  styleName: "Normal",
  canUndo: false,
  canRedo: false,
  inTable: false,
  hasObject: false,
  objectKind: "",
  inHeaderFooter: false,
  tracking: false,
  showingChanges: false,
  painterActive: false,
  formattingMarks: false,
  darkDoc: false,
  multiPage: false,
};

export const docsUiSlice = defineSlice<DocsUiState>("docsUi", () => ({
  syncTick: 0,
  docName: "Untitled.docx",
  docState: "Opened",
  dirty: false,
  reviewMode: "editing",
  readOnlyReason: "",
  compatChip: null,

  statusText: "Loading engine…",
  statusKind: "normal",
  pageLabel: "Page 1 / 1",
  wordCountText: "",
  langLabel: "",
  zoomPct: 100,
  zoomMode: "custom",
  accessBadge: null,

  fmt: { ...DEFAULT_FMT },

  commandPaletteOpen: false,
  contextMenu: null,
  selToolbar: null,
  linkChip: null,
  pasteOptions: null,
  toast: null,
  undoSnackbar: null,
  draftRecovery: null,
  versionPreview: null,

  activePanel: null,
  panelTick: 0,
  modal: null,
}));

export function setDocsUi(
  patch: Partial<DocsUiState> | ((s: DocsUiState) => Partial<DocsUiState>),
  scope?: DocsScope | null,
): void {
  const s = scope ?? maybeCurrentScope();
  if (s) docsUiSlice.set(s, patch);
}

export function getDocsUi(scope?: DocsScope | null): DocsUiState | null {
  const s = scope ?? maybeCurrentScope();
  return s ? docsUiSlice.get(s) : null;
}

export function bumpDocsSync(scope?: DocsScope | null): void {
  setDocsUi((s) => ({ syncTick: s.syncTick + 1 }), scope);
}

export function openDocsPanel(panel: DocsPanelId, scope?: DocsScope | null): void {
  setDocsUi((s) => ({ activePanel: panel, panelTick: s.panelTick + 1 }), scope);
}

export function toggleDocsPanel(panel: DocsPanelId, scope?: DocsScope | null): void {
  setDocsUi(
    (s) => ({ activePanel: s.activePanel === panel ? null : panel, panelTick: s.panelTick + 1 }),
    scope,
  );
}

export function closeDocsPanel(scope?: DocsScope | null): void {
  setDocsUi({ activePanel: null }, scope);
}
