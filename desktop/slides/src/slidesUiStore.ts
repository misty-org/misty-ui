// SPDX-License-Identifier: Apache-2.0

import { defineSlice, maybeCurrentScope, type SlidesScope } from "./scope";
import type { ShapeCatalogGroup, ShapeCatalogItem } from "./editor.shapes";
import type { AnimationEffect } from "./editor.show";
import type { ShapeBox } from "./editor.selection";

export type SlidesPaneId = "format" | "selection" | "comments" | "animation" | "alt-text";
export type SlidesViewMode = "normal" | "outline" | "sorter" | "notes";
export type FormatPageId = "fill" | "effects" | "size" | "text";
export type DeckExtension = "pptx" | "potx" | "ppsx" | "pptm" | "potm" | "ppsm";

export interface DocumentInfo {
  slides: number;
  words: number;
  title?: string;
  tags?: string;
  comments?: string;
  categories?: string;
  subject?: string;
  company?: string;
  manager?: string;
  author?: string;
  modified?: string;
  created?: string;
  lastModifiedBy?: string;
  format: string;
  custom?: Array<[string, string, string]>;
  [key: string]: unknown;
}

export interface FontDialogInitial {
  font: string;
  size: string;
  style: string;
  underline: string;
  strike: string;
  baseline: number;
  spacing: number;
}

export interface ChoiceOption {
  label: string;
  hint?: string;
  active?: boolean;
  onPick: () => void;
}

export interface ThemeCardOption {
  label: string;
  font: string;
  colors: string[];
  onPick: () => void;
}

export interface ChartSeries {
  name: string;
  values: string[];
}

export type SlidesModalState =
  | { kind: "message"; title: string; text: string; detail?: string }
  | { kind: "report"; title: string; lines: string[] }
  | { kind: "shortcuts" }
  | { kind: "choices"; title: string; description?: string; items: ChoiceOption[] }
  | { kind: "confirm"; title: string; text: string; actions: { label: string; primary?: boolean; onClick: () => void }[] }
  | { kind: "prompt"; title: string; label: string; value: string; maxLength?: number; submitLabel: string; onSubmit: (val: string) => void }
  | { kind: "number"; title: string; label: string; value: number; min: number; max: number; step: number; checkboxLabel?: string; checked?: boolean; onSubmit: (val: number, checked: boolean) => void }
  | { kind: "customSize"; widthIn: number; heightIn: number; min: number; max: number; onSubmit: (w: number, h: number) => void }
  | { kind: "themes"; title: string; subtitle: string; cards: ThemeCardOption[] }
  | { kind: "background"; onApply: (mode: "solid" | "gradient" | "reset", c1: number, c2: number, angle: number, all: boolean) => void }
  | { kind: "find"; replace: boolean }
  | { kind: "symbol"; symbols: number[]; onPick: (ch: string) => void }
  | { kind: "link"; currentUrl: string | null; onSave: (url: string) => Promise<string | null>; onRemove?: () => Promise<void> }
  | { kind: "headerFooter"; onApply: (opts: { date: string; footer: string; slideNumber: boolean; hideOnTitle: boolean; all: boolean }) => void }
  | { kind: "tablePicker"; onPick: (rows: number, cols: number) => void }
  | { kind: "chartData"; kindCode: string; cats: string[]; series: ChartSeries[]; onSave: (cats: string[], series: ChartSeries[]) => void }
  | { kind: "font"; startTab: "Font" | "Character Spacing"; initial: FontDialogInitial; families: string[]; onApply: (fields: string[]) => void }
  | { kind: "saveAs"; deckName: string; macros: boolean; offered: DeckExtension[]; initialExt: DeckExtension; onSave: (stem: string, ext: DeckExtension) => void }
  | {
      kind: "properties";
      deckName: string;
      info: DocumentInfo;
      onCommitField: (key: string, val: string) => Promise<boolean>;
      onRefresh: () => Promise<DocumentInfo>;
      onSetCustom: (name: string, code: number, value: string) => Promise<{ ok: boolean; error?: string }>;
      onRemoveCustom: (name: string) => Promise<{ ok: boolean; error?: string }>;
    };

export interface ComboOption {
  v: string;
  label: string;
  title?: string;
  font?: string;
}

export type SlidesPopoverState =
  | { kind: "shapes"; groups: ShapeCatalogGroup[]; icons: Map<string, string>; onPick: (item: ShapeCatalogItem) => void }
  | { kind: "color"; title: string; colours: string[]; noneLabel: string; onPick: (spec: string) => void }
  | {
      kind: "outline";
      colours: string[];
      onPickColor: (spec: string) => void;
      onPickWeight: (emu: string) => void;
      onPickDash: (token: string) => void;
      onPickArrow: (token: string) => void;
    }
  | { kind: "styles"; colours: string[]; onPick: (row: number, col: number) => void }
  | { kind: "highlight"; onPick: (spec: string) => void }
  | { kind: "combo"; title: string; options: ComboOption[]; current: string; onPick: (v: string) => void };

export interface SlidesContextMenuState {
  x: number;
  y: number;
  ids: readonly (string | null)[];
}

export interface SlideSectionEntry {
  name: string;
  first: number;
}

export interface SelectionPaneItem {
  node: number;
  name: string;
  kind: string;
  hidden: boolean;
}

export interface CommentAuthor {
  name?: string;
  initials?: string;
}

export interface CommentEntry {
  id: string;
  author?: CommentAuthor;
  created?: string;
  text: string;
}

export interface CommentThread extends CommentEntry {
  node: number;
  x?: number;
  y?: number;
  resolved?: boolean;
  replies: CommentEntry[];
}

export interface CommentComposing {
  node: number;
  x: number;
  y: number;
}

export interface OutlineSlideData {
  index: number;
  part: number;
  titleNode: number;
  bodyNode: number;
  title: string | null;
  body: string | null;
  error?: string;
}

export interface NotesPageData {
  imgUrl: string | null;
  notes: string;
  empty: boolean;
  error: string | null;
}

export type NotesRun = [string, number];
export type NotesParagraph = NotesRun[];

export interface SlidesUiState {
  syncTick: number;
  commandPaletteOpen: boolean;
  contextMenu: SlidesContextMenuState | null;
  contextual: Record<string, boolean>;
  modal: SlidesModalState | null;
  popover: SlidesPopoverState | null;
  activePane: SlidesPaneId | null;

  // Header & status bar
  renaming: boolean;
  reportCount: number;
  dropActive: boolean;
  emptyState: boolean;
  slideFrameVisible: boolean;
  zoomed: boolean;

  // Thumbnails & sections
  thumbCount: number;
  currentSlide: number;
  thumbAspectRatio: string;
  thumbUrls: Record<number, string>;
  hiddenSlides: boolean[];
  sections: SlideSectionEntry[];
  collapsedSections: number[];

  // Views
  viewMode: SlidesViewMode;
  notesPage: NotesPageData | null;
  outlineSlides: OutlineSlideData[];

  // Speaker notes
  notesParagraphs: NotesParagraph[];
  notesCaret: [number, number] | null;
  notesVersion: number;

  // Print sheet
  printUrls: string[];

  // Side panes state
  formatPaneTab: FormatPageId;
  formatShape: ShapeBox | null;
  selectionItems: SelectionPaneItem[];
  selectedNodes: number[];
  commentThreads: CommentThread[];
  activeCommentId: string | null;
  commentComposing: CommentComposing | null;
  authorHasName: boolean;
  commentSlideWidth: number;
  commentSlideHeight: number;
  animations: AnimationEffect[];
  animationNames: Record<number, string>;
  chosenAnimation: number;
  animationReadError: string;
  altTextTarget: { key: string; value: string } | null;
}

export const slidesUiSlice = defineSlice<SlidesUiState>("ui", () => ({
  syncTick: 0,
  commandPaletteOpen: false,
  contextMenu: null,
  contextual: { shape: false, table: false, chart: false, picture: false },
  modal: null,
  popover: null,
  activePane: null,

  renaming: false,
  reportCount: 0,
  dropActive: false,
  emptyState: true,
  slideFrameVisible: false,
  zoomed: false,

  thumbCount: 0,
  currentSlide: 0,
  thumbAspectRatio: "16 / 9",
  thumbUrls: {},
  hiddenSlides: [],
  sections: [],
  collapsedSections: [],

  viewMode: "normal",
  notesPage: null,
  outlineSlides: [],

  notesParagraphs: [],
  notesCaret: null,
  notesVersion: 0,

  printUrls: [],

  formatPaneTab: "fill",
  formatShape: null,
  selectionItems: [],
  selectedNodes: [],
  commentThreads: [],
  activeCommentId: null,
  commentComposing: null,
  authorHasName: false,
  commentSlideWidth: 0,
  commentSlideHeight: 0,
  animations: [],
  animationNames: {},
  chosenAnimation: -1,
  animationReadError: "",
  altTextTarget: null,
}));

export function setSlidesUi(patch: Partial<SlidesUiState> | ((s: SlidesUiState) => Partial<SlidesUiState>), scope?: SlidesScope | null): void {
  const s = scope ?? maybeCurrentScope();
  if (s) slidesUiSlice.set(s, patch);
}

export function getSlidesUi(scope?: SlidesScope | null): SlidesUiState | null {
  const s = scope ?? maybeCurrentScope();
  return s ? slidesUiSlice.get(s) : null;
}

export function isModalOpen(): boolean {
  const ui = getSlidesUi();
  return Boolean(ui && (ui.modal || ui.commandPaletteOpen));
}
