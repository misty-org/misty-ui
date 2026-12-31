// SPDX-License-Identifier: Apache-2.0

import { defineSlice, maybeCurrentScope, type SheetsScope } from "./scope";
import type { OfficeMenuSection } from "../../office-chrome";

export type SheetsPanelId = "dv" | "cf" | "table" | "pivot" | "chart" | "page" | "stats" | "history" | "comments";

export interface SheetTabItem {
  index: number;
  name: string;
  visible: boolean;
  protected: boolean;
  color: string;
}

export interface SheetsToolbarFormatState {
  font: string;
  size: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  align: string;
  valign: string;
  wrap: boolean;
  clip: boolean;
  merged: boolean;
  numfmt: string;
  numfmtLabel: string;
  painterActive: boolean;
  filterActive: boolean;
  canUndo: boolean;
  canRedo: boolean;
  undoTip: string;
  redoTip: string;
  borderKind: string;
}

export interface SheetsContextMenuItem {
  kind?: "item" | "separator" | "label";
  label?: string;
  shortcut?: string;
  checked?: boolean;
  disabled?: boolean;
  danger?: boolean;
  onSelect?: () => void;
  children?: SheetsContextMenuItem[];
}

export interface SheetsContextMenuState {
  x: number;
  y: number;
  items: SheetsContextMenuItem[];
}

export interface SheetsColumnFilterState {
  col: number;
  x: number;
  y: number;
  values: { v: string; c: boolean }[];
  custom: boolean;
  truncated: boolean;
  onApply: (excluded: string[]) => void;
  onClear: () => void;
  onSort: (asc: boolean) => void;
  onCondition: () => void;
}

export type SheetsToolbarPopover =
  | { kind: "font" }
  | { kind: "size" }
  | { kind: "fontColor" }
  | { kind: "fillColor" }
  | { kind: "border" }
  | { kind: "rotate" }
  | { kind: "numfmt" }
  | { kind: "merge" }
  | { kind: "valign" }
  | { kind: "freeze" }
  | { kind: "sort" };

export interface SheetsAcState {
  x: number;
  y: number;
  matches: { n: string; sig: string; kind?: string; d?: string }[];
  idx: number;
  onPick: (name: string) => void;
}

export interface SheetsSigTipState {
  x: number;
  y: number;
  html?: never;
  name: string;
  params: string[];
  activeParam: number;
  desc: string;
}

export interface SheetsCommentTipState {
  x: number;
  y: number;
  author?: string;
  text: string;
  isNote?: boolean;
}

export interface SheetsNoteEditorState {
  sheet: number;
  row: number;
  col: number;
  author: string;
  text: string;
  original: string;
  x: number;
  y: number;
  hidden: boolean;
}

export interface SheetsDvPromptState {
  x: number;
  y: number;
  title: string;
  text: string;
}

export interface SheetsFillOptionsState {
  x: number;
  y: number;
  onPick: (mode: string, label: string) => void;
}

export interface SheetsFindMatch {
  s: number;
  r: number;
  c: number;
  v: string;
  f: string;
}

export interface SheetsFindState {
  open: boolean;
  tab: "find" | "replace";
  what: string;
  with: string;
  within: "sheet" | "workbook";
  search: "rows" | "columns";
  lookIn: "formulas" | "values" | "notes";
  matchCase: boolean;
  whole: boolean;
  options: boolean;
  matches: SheetsFindMatch[];
  activeIdx: number;
}

export type SheetsModalState =
  | {
      kind: "messageBox";
      title: string;
      message: string;
      icon: "warning" | "info" | "error";
      buttons: { id: string; label: string; primary?: boolean }[];
      choices?: [string, string][];
      initialChoice?: string;
      onResolve: (answer: string, choice?: string) => void;
    }
  | { kind: "confirm"; title: string; message: string; confirmLabel: string; onResolve: (ok: boolean) => void }
  | { kind: "shortcuts" }
  | { kind: "about"; version: string }
  | { kind: "importIssues"; issues: string[] }
  | { kind: "formatCells" }
  | { kind: "cellStyles" }
  | { kind: "customFormat"; initial: string; sample: number | string | null; onApply: (fmt: string) => void }
  | { kind: "sort" }
  | { kind: "condition"; col: number }
  | { kind: "hyperlink" }
  | { kind: "createTable" }
  | { kind: "pasteSpecial" }
  | { kind: "textToColumns" }
  | { kind: "size"; axis: "col" | "row"; index?: number; current: number; label: string; onApply: (v: number) => void }
  | { kind: "properties" }
  | { kind: "insertDelete"; insert: boolean }
  | { kind: "goTo" }
  | { kind: "goToSpecial" }
  | { kind: "nameManager" }
  | { kind: "editName"; editing: { name: string; refersTo: string; sheet: number; comment?: string } | null; fromManager: boolean }
  | { kind: "protectSheet"; sheetIndex: number; initialAllowed: string; isProtected: boolean }
  | { kind: "confirmPassword"; sheetIndex: number; password: string; allowed: string }
  | { kind: "unprotectSheet"; sheetIndex: number }
  | { kind: "goalSeek" }
  | { kind: "manageCf" }
  | { kind: "quickCf"; ruleKey: string; title: string; lead: string; kindCode: string; op?: string; rank?: boolean; pct?: boolean; average?: boolean }
  | { kind: "insertFunction" }
  | { kind: "createChart"; kindCode: string }
  | { kind: "createPivot" }
  | { kind: "macros" }
  | { kind: "vba" };

export interface SheetsBannerState {
  message: string;
  actionLabel?: string;
  secondaryLabel?: string;
  onAction?: () => void;
  onSecondary?: () => void;
  onDismiss?: () => void;
}

export interface SheetsNetNoticeState {
  title: string;
  site: string;
  who: string;
  detail: string;
  onEnable: () => void;
  onDisable: () => void;
}

export interface SheetsUiState {
  syncTick: number;
  commandPaletteOpen: boolean;
  renaming: boolean;
  settingsOpen: boolean;
  scrollSpeed: number;
  contextual: { chart: boolean; pivot: boolean; table: boolean };
  menus: OfficeMenuSection[];
  fmt: SheetsToolbarFormatState;

  // Formula bar
  formulaExpanded: boolean;
  formulaHeightPx: number | null;
  cellRefValue: string;
  refMirror: { target: "formula" | "inline"; parts: [string, string | null][] } | null;

  // Sheet bar
  sheets: SheetTabItem[];
  activeSheet: number;
  renamingSheet: number | null;
  sheetBarSplitPct: number;

  // Status bar
  statusText: string;
  statusKind: "normal" | "error" | "warn";
  fileProgress: { label: string; pct: number | null } | null;
  capsLock: boolean;
  numLock: boolean;
  selStats: { label: string; value: string }[];
  statusPrefs: Record<string, boolean>;
  keepWaiting: { label: string; onAgain: () => void } | null;

  // Canvas a11y mirror
  a11yGrid: {
    rows: number[];
    cols: number[];
    cells: Record<string, string>;
    sel: { r0: number; c0: number; r1: number; c1: number };
  } | null;

  // Overlays & popovers
  acMenu: SheetsAcState | null;
  sigTip: SheetsSigTipState | null;
  commentTip: SheetsCommentTipState | null;
  noteEditor: SheetsNoteEditorState | null;
  dvPrompt: SheetsDvPromptState | null;
  fillOptions: SheetsFillOptionsState | null;
  contextMenu: SheetsContextMenuState | null;
  columnFilter: SheetsColumnFilterState | null;
  popover: SheetsToolbarPopover | null;

  // Notification bars
  macroBar: SheetsBannerState | null;
  cfBar: SheetsBannerState | null;
  netBar: SheetsBannerState | null;
  netNotice: SheetsNetNoticeState | null;

  // Side panel & Modals
  activePanel: SheetsPanelId | null;
  panelTick: number;
  modal: SheetsModalState | null;
  findModal: SheetsFindState;
}

const DEFAULT_FMT: SheetsToolbarFormatState = {
  font: "",
  size: "11",
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  align: "",
  valign: "bottom",
  wrap: false,
  clip: false,
  merged: false,
  numfmt: "",
  numfmtLabel: "General",
  painterActive: false,
  filterActive: false,
  canUndo: false,
  canRedo: false,
  undoTip: "Undo (Ctrl+Z)",
  redoTip: "Redo (Ctrl+Y)",
  borderKind: "all",
};

const DEFAULT_FIND: SheetsFindState = {
  open: false,
  tab: "find",
  what: "",
  with: "",
  within: "sheet",
  search: "rows",
  lookIn: "formulas",
  matchCase: false,
  whole: false,
  options: false,
  matches: [],
  activeIdx: -1,
};

export const sheetsUiSlice = defineSlice<SheetsUiState>("ui", () => ({
  syncTick: 0,
  commandPaletteOpen: false,
  renaming: false,
  settingsOpen: false,
  scrollSpeed: 0.8,
  contextual: { chart: false, pivot: false, table: false },
  menus: [],
  fmt: { ...DEFAULT_FMT },

  formulaExpanded: false,
  formulaHeightPx: null,
  cellRefValue: "A1",
  refMirror: null,

  sheets: [],
  activeSheet: 0,
  renamingSheet: null,
  sheetBarSplitPct: 45,

  statusText: "loading engine…",
  statusKind: "normal",
  fileProgress: null,
  capsLock: false,
  numLock: false,
  selStats: [],
  statusPrefs: {
    cellMode: true,
    capsLock: false,
    numLock: false,
    average: true,
    count: true,
    numericalCount: false,
    minimum: false,
    maximum: false,
    sum: true,
    zoomSlider: true,
    zoom: true,
  },
  keepWaiting: null,

  a11yGrid: null,

  acMenu: null,
  sigTip: null,
  commentTip: null,
  noteEditor: null,
  dvPrompt: null,
  fillOptions: null,
  contextMenu: null,
  columnFilter: null,
  popover: null,

  macroBar: null,
  cfBar: null,
  netBar: null,
  netNotice: null,

  activePanel: null,
  panelTick: 0,
  modal: null,
  findModal: { ...DEFAULT_FIND },
}));

export function setSheetsUi(
  patch: Partial<SheetsUiState> | ((s: SheetsUiState) => Partial<SheetsUiState>),
  scope?: SheetsScope | null,
): void {
  const s = scope ?? maybeCurrentScope();
  if (s) sheetsUiSlice.set(s, patch);
}

export function getSheetsUi(scope?: SheetsScope | null): SheetsUiState | null {
  const s = scope ?? maybeCurrentScope();
  return s ? sheetsUiSlice.get(s) : null;
}

export function isSheetsModalOpen(): boolean {
  const ui = getSheetsUi();
  return Boolean(ui && (ui.modal || ui.commandPaletteOpen || ui.settingsOpen || ui.netNotice));
}

export function bumpSheetsSync(): void {
  setSheetsUi((s) => ({ syncTick: s.syncTick + 1 }));
}
