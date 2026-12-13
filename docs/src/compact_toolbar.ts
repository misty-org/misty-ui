// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The compact (Docs-shaped) toolbar: its layout table, its grouping, and the
// reflow that keeps it from ever scrolling sideways.
//
// Extracted from `main.js` (HF-085 ratchet) so the layout is data a test can
// read, and so the grouping and overflow logic are not another 200 lines in the
// god file. The module owns DOM, but it owns only THIS bar: everything it needs
// from the editor — the command registry, the click binder, the enablement
// lists, the popover manager — arrives in `createCompactToolbar`'s dependency
// bag, so nothing here imports `main.js` back.
//
// ---- What this bar is, and where its shape comes from ----------------------
//
// Contents and order follow **Google Docs**, which is the chrome this imitates.
// Docs reads, left to right: undo · redo · print · spellcheck · paint format ‖
// zoom ‖ style ‖ font ‖ size −/+ ‖ B I U · text colour · highlight ‖ link ·
// comment · image ‖ align · line spacing · checklist · lists · indent ∓ · clear
// formatting. Where Docs has something this engine does not, the row is absent
// rather than present-and-dead (docs/63 forbids dead controls).
//
// The bar is DECLARED, not hand-bound. Each row names a command id that already
// exists in `editorCommands()`, so enablement, activation and pressed state all
// come from the one registry entry the ribbon and the palette use. The
// alternative — a second set of listeners — is exactly the drift docs/105
// UX-004/UX-005 records.
//
// `icon` is a Material Symbols ligature from the SELF-HOSTED face (docs: never
// add a CDN link, `chrome_fonts.test.mjs` forbids it).
//
// ---- Grouping (docs/115 §8) ------------------------------------------------
//
// Rows are grouped, and the GROUP is the unit of three separate things:
//
//   1. **Reading.** Related controls sit flush against each other with a gap —
//      and at the marked boundaries a rule — between groups, the way Docs
//      draws its toolbar. The bar used to be 26 equal-weight buttons in one
//      undifferentiated run.
//   2. **Announcement.** Each group is a `role="group"` with a name, so a
//      screen reader says "Lists, group" instead of three anonymous buttons.
//      This is the ribbon's `.rgroup` treatment, applied here.
//   3. **Folding.** When the bar cannot fit, whole groups move into the "⋯"
//      overflow menu, right to left, pinned groups last. That is
//      `updateRibbonOverflow`'s algorithm, and it is what Google Docs does at
//      narrow widths. The bar therefore NEVER scrolls sideways.
//
// ---- Alignment is one control, not four (Google Docs) ----------------------
//
// Docs puts a single align dropdown in its toolbar — "the align dropdown in the
// main toolbar will left align, center, right align, and justify selected
// text". This bar did the opposite: four equal buttons, 136px, none of which
// ever lit up, because `updateToolbar` reflects alignment onto the ribbon's
// four elements by id and the compact copies were not among them. One trigger
// whose icon reports the current alignment, opening a menu of the same four
// registry commands, is both the Docs shape and the smaller one.

// ---- Tables (TBL-18) -------------------------------------------------------
//
// The compact bar shipped with NO table command at all, so switching the chrome
// to the Docs-shaped bar took every structural table capability off the screen:
// the contextual Table BAND is a ribbon tab, and in compact mode there is no
// ribbon. Google Docs solves this with a Format ▸ Table submenu, which is a
// menu and not twenty buttons, and that is what this borrows — one trigger whose
// menu is `APP_MENU_SECTIONS.table`, the SAME declaration the Table menu and the
// palette render, so the three cannot disagree about which commands exist, what
// they are called, or when they refuse.
//
// Its two names come from the CATALOGUE (`appMenuBar.table`, already translated
// into all eighteen languages for the menu bar) rather than from a fresh English
// literal: the bar's older group labels are raw English under a ratchet, and the
// way to not make that worse is to not add to it.
//
// **It is CONTEXTUAL, and that is not a width dodge — it is the standard.** The
// ribbon's own Table tab appears only when the caret is in a table; Word's Table
// Layout tab is contextual too, and Docs shows its table toolbar only over a
// table. The width matters as well, and honestly: measured at the 1280px budget
// this bar is held to, the twelve resting groups need 1237px of an available
// 1256, so a permanent thirteenth group would have folded another one into the
// `⋯` menu at the default viewport. Outside a table the capability is not gone —
// the compact chrome's Table MENU carries every row, disabled with its reason,
// which is where "never a dead control" is met.
import { APP_MENU_SECTIONS, TABLE_MENU_LABELS, sectionCommandIds } from "./command_taxonomy";
import type { MenuBand } from "./command_taxonomy";
import { createMenuSheet } from "./menu_sheet";
import { onChromeScaleChange } from "./chrome_scale";
import { closePopover, definePopover, popoverIsOpen, type Popover } from "./popover_manager";
import { currentScope, defineLocal, defineSlice, elementOf } from "./scope";

export type AdoptedControl = "zoom" | "style" | "font" | "size";

export interface CompactButtonItem {
  kind?: undefined;
  id: string;
  icon: string;
  toggle?: boolean;
  fmt?: string;
  needs?: "run" | "para";
  popup?: string;
  controls?: string;
}

export interface CompactAdoptItem {
  kind: "adopt";
  control: AdoptedControl;
}

export interface CompactAlignItem {
  kind: "align";
  ids: string[];
  icons: Record<string, string>;
}

export interface CompactMenuItem {
  kind: "menu";
  id: string;
  icon: string;
  labelKey: string;
  sections: MenuBand[];
  labels?: Map<string, string>;
  adopt?: AdoptedControl[];
  adoptLabelKey?: string;
}

export type CompactToolbarItem = CompactButtonItem | CompactAdoptItem | CompactAlignItem | CompactMenuItem;

export interface CompactToolbarGroup {
  group: string;
  label?: string;
  labelKey?: string;
  pinned?: boolean;
  divider?: boolean;
  contextual?: boolean;
  items: CompactToolbarItem[];
}

export interface SheetStateEntry {
  from: string;
  strip?: string;
  radio?: boolean;
}

export interface CompactCommand {
  id: string;
  label: string;
  shortcut?: string;
  enabled?: boolean | null;
  disabledReason?: string;
  run: (anchor?: HTMLElement) => void;
}

export interface CompactToolbarPopover {
  close?: () => void;
}

export interface CompactToolbarDeps {
  host: HTMLElement | null;
  editorCommands: (opts: { surface: string }) => CompactCommand[];
  onButton: (el: HTMLElement, fn: () => void) => void;
  registerPopover: (trigger: HTMLElement, surface: HTMLElement, reflect: () => void) => CompactToolbarPopover | null | undefined;
  runControls: HTMLElement[];
  paraControls: HTMLElement[];
  formatToggleCache: { clear(): void };
  localizeShortcut?: (text: string) => string;
  table?: CompactToolbarGroup[];
  phoneTable?: CompactToolbarGroup[];
  isPhone?: () => boolean;
}


/** One command button of the bar as it renders: its words already resolved from the registry. */
export interface CompactButtonView {
  kind: "button";
  commandId: string;
  icon: string;
  label: string;
  title: string;
  toggle: boolean;
  fmt: string | null;
  popup: string | null;
  controls: string | null;
  needs: "run" | "para" | null;
}

export interface CompactAdoptView {
  kind: "adopt";
  control: AdoptedControl;
}

export interface CompactAlignTriggerView {
  kind: "align";
}

export interface CompactMenuTriggerView {
  kind: "menu";
  id: string;
}

export type CompactItemView = CompactButtonView | CompactAdoptView | CompactAlignTriggerView | CompactMenuTriggerView;

export interface CompactGroupView {
  group: string;
  label: string | null;
  labelKey: string | null;
  divider: boolean;
  pinned: boolean;
  contextual: boolean;
  items: CompactItemView[];
}

export interface CompactAlignRowView {
  id: string;
  alignKey: string;
  icon: string;
  label: string;
  title: string;
  checked: boolean;
}

export interface CompactAlignView {
  icon: string;
  label: string | null;
  rows: CompactAlignRowView[];
}

export type CompactChecked = "true" | "false" | "mixed";

export interface CompactMenuRowView {
  kind: "row";
  commandId: string;
  label: string;
  stateFrom: string | null;
  radio: boolean;
  checked: CompactChecked;
  disabled: boolean;
  title: string | null;
}

export interface CompactMenuToggleView {
  commandId: string;
  stateFrom: string;
  icon: string;
  label: string;
  title: string;
  checked: CompactChecked;
  disabled: boolean;
}

export interface CompactMenuTogglesView {
  kind: "toggles";
  items: CompactMenuToggleView[];
}

export interface CompactMenuSectionView {
  nameKey: string;
  parts: (CompactMenuRowView | CompactMenuTogglesView)[];
}

export interface CompactMenuView {
  id: string;
  icon: string;
  labelKey: string;
  strip: { labelKey: string; controls: AdoptedControl[] } | null;
  sections: CompactMenuSectionView[];
}

/** What the compact bar and its menus render (`ui/CompactToolbarLayer.tsx`). */
export const compactToolbarSlice = defineSlice("compactToolbar", () => ({
  hosted: false,
  groups: [] as readonly CompactGroupView[],
  folded: [] as readonly string[],
  overflow: false,
  overflowShown: false,
  tableContext: false,
  align: null as CompactAlignView | null,
  menus: {} as Readonly<Record<string, CompactMenuView>>,
  adoptRevision: 0,
  measure: 0,
}));

/** What the rendered bar calls back into: the module's own handlers, and its host. */
export interface CompactToolbarHooks {
  host: HTMLElement | null;
  run(id: string, anchor?: HTMLElement): void;
  activate(menu: string, id: string, el: HTMLElement, keepsOpen: boolean): void;
  adopt(control: AdoptedControl, parent: HTMLElement, before: Element | null): void;
  isAdopted(el: Element): boolean;
  contribute(el: HTMLElement, needs: "run" | "para", on: boolean): void;
  measure(): void;
}

export const compactToolbarLocal = defineLocal("compactToolbar", () => ({ hooks: null as CompactToolbarHooks | null }));

/** The ribbon-owned controls this bar borrows, by row `control` key.
 *
 *  Adopted, never cloned: one element means one set of listeners, one
 *  reflected value and one disabled state, so the two chromes cannot drift
 *  apart. A clone would be a second answer to "what font is this?". */
export const ADOPTED_CONTROL_IDS: Record<AdoptedControl, string> = {
  zoom: "zoom",
  style: "stylesTrigger",
  font: "fontFamily",
  size: "fontSize",
};

/** The bar, as data.
 *
 *  `pinned` groups are the ones that stay inline longest when the bar folds:
 *  undo/redo, the style, font and size controls, and B/I/U are the controls a
 *  word processor is unusable without.
 *
 *  `divider` draws a rule before the group. The marked boundaries are the seven
 *  Docs already draws; the other group breaks read as a gap, which is also what
 *  Docs does. */
export const COMPACT_TOOLBAR: CompactToolbarGroup[] = [
  {
    group: "history",
    label: "History",
    pinned: true,
    items: [
      { id: "edit.undo", icon: "undo" },
      { id: "edit.redo", icon: "redo" },
      { id: "file.print", icon: "print" },
      { id: "format.painter", icon: "format_paint", toggle: true },
    ],
  },
  { group: "zoom", label: "Zoom", divider: true, items: [{ kind: "adopt", control: "zoom" }] },
  {
    group: "style",
    label: "Paragraph style",
    divider: true,
    pinned: true,
    items: [{ kind: "adopt", control: "style" }],
  },
  {
    group: "font",
    label: "Font",
    divider: true,
    pinned: true,
    items: [{ kind: "adopt", control: "font" }],
  },
  {
    group: "size",
    label: "Font size",
    divider: true,
    pinned: true,
    items: [
      { id: "format.shrink", icon: "remove" },
      { kind: "adopt", control: "size" },
      { id: "format.grow", icon: "add" },
    ],
  },
  {
    group: "text",
    label: "Text formatting",
    divider: true,
    pinned: true,
    items: [
      { id: "format.bold", icon: "format_bold", toggle: true, fmt: "bold", needs: "run" },
      { id: "format.italic", icon: "format_italic", toggle: true, fmt: "italic", needs: "run" },
      { id: "format.underline", icon: "format_underlined", toggle: true, fmt: "underline", needs: "run" },
      {
        id: "format.color",
        icon: "format_color_text",
        needs: "run",
        popup: "dialog",
        controls: "textColorMenu",
      },
      {
        id: "format.highlight",
        icon: "ink_highlighter",
        needs: "run",
        popup: "dialog",
        controls: "highlightMenu",
      },
    ],
  },
  {
    group: "insert",
    label: "Insert",
    divider: true,
    items: [
      { id: "insert.link", icon: "link" },
      // `review.comment`, not the context menu's `comment.add`: the same
      // mistake that cost this bar its bulleted and numbered list buttons also
      // cost it Add comment, and nothing said so.
      { id: "review.comment", icon: "add_comment" },
      { id: "insert.image", icon: "image" },
    ],
  },
  {
    // Beside Insert, because inserting a table is the gesture that creates the
    // need for these, and unpinned so it folds before B/I/U do.
    group: "table",
    labelKey: "appMenuBar.table",
    contextual: true,
    items: [
      {
        kind: "menu",
        id: "compactTable",
        icon: "grid_on",
        labelKey: "appMenuBar.table",
        sections: APP_MENU_SECTIONS.table,
        labels: TABLE_MENU_LABELS,
      },
    ],
  },
  {
    group: "align",
    label: "Alignment",
    divider: true,
    items: [
      {
        kind: "align",
        // Every one of these stays individually reachable: from this menu, from
        // the ribbon's four buttons, from the Format menu, and from the command
        // palette by its own name (UX-004 — two surfaces minimum).
        ids: [
          "paragraph.align.start",
          "paragraph.align.center",
          "paragraph.align.end",
          "paragraph.align.justify",
        ],
        icons: {
          "paragraph.align.start": "format_align_left",
          "paragraph.align.center": "format_align_center",
          "paragraph.align.end": "format_align_right",
          "paragraph.align.justify": "format_align_justify",
        },
      },
    ],
  },
  {
    group: "spacing",
    label: "Paragraph spacing",
    items: [{ id: "layout.paragraph", icon: "format_line_spacing" }],
  },
  {
    group: "lists",
    label: "Lists",
    items: [
      { id: "paragraph.list.checklist", icon: "checklist", needs: "para" },
      { id: "paragraph.list.bullet", icon: "format_list_bulleted", needs: "para" },
      { id: "paragraph.list.numbered", icon: "format_list_numbered", needs: "para" },
    ],
  },
  {
    group: "indent",
    label: "Indent",
    items: [
      { id: "paragraph.indent.decrease", icon: "format_indent_decrease", needs: "para" },
      { id: "paragraph.indent.increase", icon: "format_indent_increase", needs: "para" },
    ],
  },
  {
    // No rule before this one: in Docs the run from align to clear-formatting
    // is one undivided stretch, and the rules sit further left.
    group: "clear",
    label: "Clear formatting",
    items: [{ id: "format.clear", icon: "format_clear" }],
  },
];

// ---- The phone roster: Aa and + (docs/148 §9 item 4) ------------------------
//
// `docs/148` §8.4 argued AGAINST splitting formatting and insertion into two
// sheets, on the grounds that this bar's own `⋯` fold already IS Google's "Aa"
// sheet — and §10 recorded that discovery honestly: at 390px the fold holds
// zoom, font, size, B/I/U, colour, highlight, link, comment, image, alignment,
// lists, indent and clear-formatting, "which is Google's Aa sheet, arrived at
// without writing one."
//
// **That argument is wrong and this roster is why.** What the `⋯` fold holds is
// whatever did not fit, so its contents are a function of the WIDTH: at 390px
// the style picker is inline and at 320px it folds. A sheet whose membership
// changes when the window changes is not a designed surface — you cannot tell
// someone where a command lives, and the two phones in `PHONES` disagree about
// it. It also arrives in fold order (right to left, pinned last), which is a
// layout accident rather than a reading order. The competitive standard is a
// sheet with a STABLE, NAMED roster:
//
//   * Google Docs' **Aa** opens a panel with a **Text** section (Style, Font,
//     Size, Text colour, Highlight) and a separate **Paragraph** tab
//     (alignment, line spacing, indentation) — support answer 1663349. Its
//     **+** is the insert sheet.
//   * ONLYOFFICE's **Edit** is a bottom Sheet on a phone and a Popover on
//     anything wider (`apps/documenteditor/mobile/src/view/edit/Edit.jsx:278-302`),
//     with a tab bar keyed to the SELECTED OBJECT TYPE — text, paragraph,
//     image, shape, table, chart, header, TOC (`EditingPage.jsx:68-190`). Their
//     **Add** is a full-screen Popup with the same tab-then-push shape
//     (`src/view/add/Add.jsx:101-127`).
//
// So two references, one shape. What this roster does NOT copy is ONLYOFFICE's
// second front end: the two sheets are `kind: "menu"` entries over
// `APP_MENU_SECTIONS.format` and `APP_MENU_SECTIONS.insert` — the SAME
// declarations the Format and Insert menus and the palette already render — so
// there is no second roster to keep in step and no second answer to "where does
// this command live". Google's Text/Paragraph tab split arrives as the existing
// named BANDS (`menuGroup.font`, `menuGroup.alignment`, `menuGroup.paragraph`,
// …), which are already `role="group"` with translated names, so a screen
// reader gets more structure than a tab bar would give it, not less.
//
// The inline run is Docs': undo · redo · B · I · U · + · Aa · comment. Nothing
// else is inline, because at 320px nothing else fits and a bar that folds
// differently on two phones is the defect above.
//
// ONLYOFFICE's object-type tab keying is deliberately NOT here. The mechanism
// exists — `contextual` already shows the Table group only inside a table, and
// the object chip (`object_bar.mjs`) is this shell's answer for a selected
// drawing — so an object-keyed sheet is a data change when it is wanted. It is
// named rather than half-built.
export const PHONE_TOOLBAR: CompactToolbarGroup[] = [
  {
    // Every group name in THIS roster is a catalogue key, never an English
    // literal. The desktop roster above carries raw English under a ceiling
    // (`no_unrouted_strings.test.mjs`), and the way not to make that worse is
    // not to add to it — these keys are already translated into all nineteen
    // locales, because the menu bar and the taxonomy's bands use them.
    group: "history",
    labelKey: "menuGroup.undo",
    pinned: true,
    items: [
      { id: "edit.undo", icon: "undo" },
      { id: "edit.redo", icon: "redo" },
    ],
  },
  {
    // THE TWO SHEETS COME FIRST, AND THAT ORDER WAS FOUND BY LOOKING.
    //
    // The first version of this roster read undo · redo · B · I · U · + · Aa ·
    // comment, with all four leading groups pinned. Screenshotted at 390px, the
    // bar rendered undo · redo · B · I · U · + · ⋯ — **the Aa sheet had folded
    // and the + sheet had not**, because `reflow()` spends groups right to left
    // and Aa was the rightmost pinned one. The single most important control on
    // a phone was the one the fold paid with, and no assertion would have
    // caught it: the bar had not scrolled, nothing was off-window, and every
    // command was still reachable — through a `⋯` nobody would think to open
    // for formatting.
    //
    // So the sheets sit immediately after undo/redo and are the only groups
    // besides history that are pinned. Everything to their right is what the
    // fold is allowed to spend, in the order it should be spent: B/I/U (whose
    // three commands are inside the Aa sheet anyway, in `menuGroup.font`), then
    // zoom. Docs' left-to-right order is not a constraint here — `docs/148` §2
    // records that no Google page enumerates it, so this document does not
    // claim one either, and the fold order is a real constraint that does.
    group: "formatSheet",
    divider: true,
    pinned: true,
    labelKey: "appMenuBar.format",
    items: [
      {
        kind: "menu",
        id: "compactFormat",
        // Material Symbols' own name for the "Aa" glyph, verified present in
        // the SELF-HOSTED face (`assets/fonts/material-symbols-outlined.woff2`)
        // rather than assumed — a missing ligature renders as its own name in
        // text, which is worse than a wrong icon.
        icon: "text_format",
        labelKey: "appMenuBar.format",
        // Style, Font, Size at the top, which is where Docs' Aa panel opens.
        // See `adoptInto`: they are value pickers, not commands, and the ribbon
        // that owns them is hidden in compact chrome, so a phone without this
        // strip would have no font, no size and no paragraph style at all.
        adopt: ["style", "font", "size"],
        adoptLabelKey: "menuGroup.font",
        sections: APP_MENU_SECTIONS.format,
      },
    ],
  },
  {
    group: "insertSheet",
    divider: true,
    pinned: true,
    labelKey: "appMenuBar.insert",
    items: [
      {
        kind: "menu",
        id: "compactInsert",
        icon: "add",
        labelKey: "appMenuBar.insert",
        // `APP_MENU_SECTIONS.insert` already carries `review.comment` in its
        // `menuGroup.comments` band, which is why this roster has no separate
        // comment button: an inline one would be a second face of a command the
        // sheet beside it already offers, bought with 38px the fold needs.
        sections: APP_MENU_SECTIONS.insert,
      },
    ],
  },
  {
    // Not pinned. Every one of these three is inside the Aa sheet's
    // `menuGroup.font` band, so folding them costs a tap rather than a
    // capability — which is exactly what a fold should be allowed to cost.
    group: "text",
    labelKey: "menuGroup.font",
    divider: true,
    items: [
      { id: "format.bold", icon: "format_bold", toggle: true, fmt: "bold", needs: "run" },
      { id: "format.italic", icon: "format_italic", toggle: true, fmt: "italic", needs: "run" },
      { id: "format.underline", icon: "format_underlined", toggle: true, fmt: "underline", needs: "run" },
    ],
  },
  {
    // NO ZOOM GROUP, and the reason is worth keeping because it was got wrong
    // once. `#zoom` is a text field that lives in the STATUS BAR and that the
    // desktop roster adopts out of there. A first version of this roster left
    // it behind, and `phone-no-horizontal-scroll.spec.mjs` immediately reported
    // `footer.footer` at scrollWidth 344 against clientWidth 320 — the status
    // bar had been overflowing at 320px all along, and the desktop bar was
    // masking it by taking the control away. Adopting it here fixed that and
    // cost the bar its inline B/I/U at 390px, which is the worse trade: three
    // one-tap toggles for a percentage nobody types on a phone. So the readout
    // is hidden at this rung in `style.css` instead, which fixes the status
    // bar's own defect rather than relocating it, and zoom stays reachable from
    // the steppers beside it, from View ▸ Zoom and from pinch.
    //
    // Same contextual Table group the desktop bar carries, for the same reason:
    // in compact chrome there is no ribbon, so the Table band has no other home.
    group: "table",
    labelKey: "appMenuBar.table",
    contextual: true,
    divider: true,
    items: [
      {
        kind: "menu",
        id: "compactTable",
        icon: "grid_on",
        labelKey: "appMenuBar.table",
        sections: APP_MENU_SECTIONS.table,
        labels: TABLE_MENU_LABELS,
      },
    ],
  },
];

// ---- A sheet says what is ON (Google Docs' Aa panel; `109` HF-274) ---------
//
// The Aa sheet rendered Bold, Italic, Underline, Strikethrough, Superscript and
// Subscript as six plain rows, so nothing in it said whether the caret's text
// was already bold — and tapping Bold over bold text REMOVES bold, so a row that
// cannot say which way it will go is a row that guesses for you. Docs' Aa panel
// opens with B / I / U / S as a row of toggles that light up, and its Paragraph
// tab shows the current alignment as the selected one of four. Word's ribbon and
// this editor's own ribbon do the same. A menu row that toggles is a
// `menuitemcheckbox` (one-of-several: `menuitemradio`) with `aria-checked` —
// the WAI-ARIA menu pattern — and a sighted reader needs the same answer drawn.
//
// WHERE THE STATE COMES FROM, and why it is read rather than recomputed. Every
// one of these already has a ribbon control whose `aria-pressed` `updateToolbar`
// writes on every repaint — over a range it is the range's uniform format, over
// a caret it is the ARMED format if there is one, and "mixed" where the range
// disagrees. That arithmetic is the one answer to "is this bold?" and it lives
// in one place; a second copy here would be a second answer, which is the drift
// `ADOPTED_CONTROL_IDS` exists to prevent for the font picker. The ribbon is
// hidden in compact chrome but never leaves the DOM (ADR-044: regions are
// unpainted, not absent), so its state is always there to read. A host that
// withheld the source simply gets a plain row: no state is better than a
// guessed one.
//
// `strip` is the Material Symbols ligature for the compact toggle row; a row
// without one stays a row with a check mark. Docs' strip is B/I/U/S; superscript
// and subscript join it here because they are toggles of the same band
// (`menuGroup.font`) and six 44px targets fit a 320px sheet with room to spare.
export const SHEET_STATE: Readonly<Record<string, SheetStateEntry>> = Object.freeze<Record<string, SheetStateEntry>>({
  "format.bold": { from: "bold", strip: "format_bold" },
  "format.italic": { from: "italic", strip: "format_italic" },
  "format.underline": { from: "underline", strip: "format_underlined" },
  "format.strike": { from: "strike", strip: "format_strikethrough" },
  "format.superscript": { from: "superscript", strip: "superscript" },
  "format.subscript": { from: "subscript", strip: "subscript" },
  "paragraph.align.start": { from: "alignStart", radio: true },
  "paragraph.align.center": { from: "alignCenter", radio: true },
  "paragraph.align.end": { from: "alignEnd", radio: true },
  "paragraph.align.justify": { from: "alignJustify", radio: true },
  "paragraph.list.bullet": { from: "bulletList" },
  "paragraph.list.numbered": { from: "numberedList" },
  "paragraph.list.checklist": { from: "checkList" },
});

/** `aria-pressed` on the source → `aria-checked` on the row. "mixed" survives
 *  the trip: `menuitemcheckbox` allows it, and a selection that is half bold is
 *  exactly the case where a plain on/off would lie. A radio has no mixed. */
export function checkedFrom(pressed: string | null | undefined, { radio = false }: { radio?: boolean } = {}): "true" | "false" | "mixed" {
  if (pressed === "mixed") return radio ? "false" : "mixed";
  return pressed === "true" ? "true" : "false";
}

/** Which alignment key each align command applies, for the trigger's icon. */
const ALIGN_KEY: Record<string, string> = {
  "paragraph.align.start": "start",
  "paragraph.align.center": "center",
  "paragraph.align.end": "end",
  "paragraph.align.justify": "justify",
};

/** Every command id the bar declares, in order. The parity guard reads this:
 *  a declared id that the registry does not answer renders NOTHING, which is
 *  how `paragraph.bullets` and `paragraph.numbering` — context-menu ids that
 *  were never registry ids — sat in the table while the bar silently shipped
 *  without a bulleted or a numbered list button. */
export function compactCommandIds(table: CompactToolbarGroup[] = COMPACT_TOOLBAR): string[] {
  const ids: string[] = [];
  for (const group of table) {
    for (const item of group.items) {
      if (item.kind === "menu") {
        ids.push(...sectionCommandIds(item.sections));
        continue; // its own `id` names the TRIGGER, not a command
      }
      if ("id" in item && item.id) ids.push(item.id);
      if (item.kind === "align") ids.push(...item.ids);
    }
  }
  return ids;
}

/**
 * Builds the compact bar and keeps it fitting.
 *
 * Complexity: `render` is O(controls in the bar) — a fixed ~26 — and `reflow`
 * is O(groups). Neither touches the document, so both are O(1) in document
 * size, as every per-interaction path must be (docs/107 §4).
 */
export function createCompactToolbar({
  host,
  editorCommands,
  runControls,
  paraControls,
  formatToggleCache,
  // The registry stores chords in Apple glyphs and every other surface renders
  // them for the keyboard in front of the user (`109` HF-025 / UX-009). This bar
  // did not, so on a PC every one of its tooltips read "Undo (⌘Z)" — a key that
  // keyboard does not have. Injected rather than imported so this module stays
  // free of `main.js` (`module_seams.test.mjs`); the default keeps a caller that
  // does not pass it working, unlocalised, rather than throwing.
  localizeShortcut = (text: string) => text,
  table = COMPACT_TOOLBAR,
  // The phone's roster (see `PHONE_TOOLBAR`). Passed as a SECOND table rather
  // than as a different `createCompactToolbar` call, because one bar with two
  // rosters keeps one set of adopted controls, one overflow menu and one
  // enablement contribution — two instances would fight over `#fontFamily`.
  phoneTable = PHONE_TOOLBAR,
  // Resolved at RENDER time, never captured: crossing the rung re-renders, and
  // a bar that had captured the answer at construction would be a phone bar on
  // a desktop for the rest of the session. Defaults to "never a phone" so every
  // existing caller and every unit test is unchanged.
  isPhone = () => false,
}: CompactToolbarDeps) {
  /** The roster in force. A function, not a value, for the reason above. */
  const roster = () => (isPhone() ? phoneTable : table);
  const scope = currentScope();
  /** Where each adopted control came from, so leaving compact mode restores the
   *  ribbon exactly rather than leaving a hole in it. */
  const adoptedHome = new Map<HTMLElement, { parent: ParentNode | null; next: ChildNode | null }>();
  /** What this bar pushed into the shared enablement lists last render. They
   *  are module-level arrays in main.js; pushing every render without removing
   *  the previous nodes leaks a growing list of DETACHED buttons that
   *  `updateToolbar` then writes `disabled` into forever. */
  const contributed: [HTMLElement[], HTMLElement][] = [];
  const mounted = new Map<HTMLElement, HTMLElement[]>();
  let contributing = false;
  let adopting = false;
  /** Whether the caret is in a table, which is what shows the contextual group.
   *  Kept here rather than asked per frame: the bar renders on mode entry and
   *  this is pushed in by the one toolbar sync that already knows. */
  let tableContext = false;
  let overflowPopover: Popover | null = null;
  let alignPopover: Popover | null = null;
  let alignEntry: CompactAlignItem | null = null;
  let currentAlign = "start";

  const registry = () =>
    new Map(editorCommands({ surface: "compact" }).map((command): [string, CompactCommand] => [command.id, command]));

  /** Runs a registry command by id, resolved LIVE. `enabled` is a BOOLEAN on
   *  this registry, not a predicate — every other surface gates on
   *  `enabled === false`. Calling it threw on every click, once. */
  function runCommand(id: string, anchor?: HTMLElement): void {
    const live = editorCommands({ surface: "compact" }).find((c) => c.id === id);
    if (live && live.enabled !== false) live.run(anchor);
  }

  function titleFor(command: CompactCommand): string {
    return command.shortcut ? localizeShortcut(`${command.label} (${command.shortcut})`) : command.label;
  }

  function releaseContributed(): void {
    for (const [list, el] of contributed) {
      const at = list.indexOf(el);
      if (at !== -1) list.splice(at, 1);
    }
    contributed.length = 0;
  }

  function contribute(el: HTMLElement, needs: "run" | "para", on: boolean): void {
    const list = needs === "run" ? runControls : paraControls;
    if (!on) {
      mounted.delete(el);
      for (let i = contributed.length - 1; i >= 0; i--) {
        if (contributed[i][1] !== el) continue;
        const at = contributed[i][0].indexOf(el);
        if (at !== -1) contributed[i][0].splice(at, 1);
        contributed.splice(i, 1);
      }
      return;
    }
    mounted.set(el, list);
    if (contributing && !contributed.some(([, held]) => held === el)) {
      list.push(el);
      contributed.push([list, el]);
    }
  }

  /** Returns every adopted control to its original parent and position. */
  function releaseAdoptedControls(): void {
    for (const [el, home] of adoptedHome) {
      el.classList.remove("cadopted");
      el.style.minWidth = "";
      if (home.parent) home.parent.insertBefore(el, home.next);
    }
    adoptedHome.clear();
  }

  function release(): void {
    adopting = false;
    contributing = false;
    releaseAdoptedControls();
    releaseContributed();
  }

  /** Moves one ribbon-owned value control into `parent`, before `before`. */
  function adopt(control: AdoptedControl, parent: HTMLElement, before: Element | null): void {
    if (!adopting) return;
    const el = elementOf(scope, ADOPTED_CONTROL_IDS[control]);
    if (!el) return;
    if (!adoptedHome.has(el)) {
      adoptedHome.set(el, { parent: el.parentNode, next: el.nextSibling });
    }
    el.classList.add("cadopted");
    // Already here from the last fill: leave it, for the reason `fillMenu`
    // keeps the strip — moving a focused control blurs it.
    if (el.parentNode !== parent) parent.insertBefore(el, before);
  }

  function isAdopted(el: Element): boolean {
    return adoptedHome.has(el as HTMLElement);
  }

  function buttonView(command: CompactCommand, entry: CompactButtonItem): CompactButtonView {
    return {
      kind: "button",
      commandId: command.id,
      icon: entry.icon,
      label: command.label,
      title: titleFor(command),
      toggle: !!entry.toggle,
      // `updateToolbar` reflects pressed state across EVERY surface by querying
      // `[data-fmt]`, and enablement via the `runControls`/`paraControls` lists.
      // Stamping the same attribute is what makes one sync serve both chromes.
      fmt: entry.fmt ?? null,
      popup: entry.popup ?? null,
      controls: entry.controls ?? null,
      needs: entry.needs ?? null,
    };
  }

  // ---- A declared dropdown of registry rows (the Table menu) ----------------
  // Trigger and surface are created ONCE and the ROWS are rebuilt every time the
  // menu opens, which is the only shape that can be honest here: whether Merge
  // cells is available depends on the selection at the moment of asking, and the
  // bar renders on mode entry. Rebuilding on open is also what keeps the bar off
  // the keystroke path — `editorCommands` walks the caret's table, so asking it
  // per keystroke is exactly the O(document) typing `main-thread-budget` guards.
  const menus = new Map<string, Popover>();

  function ensureMenu(entry: CompactMenuItem): Popover {
    const known = menus.get(entry.id);
    if (known) return known;
    // The handle is kept: a row that RUNS a command closes its sheet through
    // the manager (see `fillMenu`), so `aria-expanded` and the keyboard's place
    // go back with it rather than being stranded by a bare `hidden = true`.
    const popover = definePopover(entry.id, () => fillMenu(entry), {}, scope);
    menus.set(entry.id, popover);
    watchSheetState(entry, popover);
    // Filled once here as well as on every open. Two reasons, and neither is
    // cosmetic: the rows are then in the DOM for anything that asks what this
    // bar offers — including the guard that fails the build when a declared
    // command id renders nothing, which is how the bar once shipped with no
    // bulleted and no numbered list button — and a surface that is empty until
    // it is opened cannot be told apart from one that is empty because the
    // command set vanished.
    fillMenu(entry);
    return popover;
  }

  /** Keeps a sheet's state-bearing rows in step with their sources WHILE IT IS
   *  OPEN, not only when it is filled.
   *
   *  The open sheet IS refilled on every `updateToolbar` (through
   *  `reflectOpenPopovers`), so for the font toggles a refill alone would do —
   *  but `updateToolbar` calls that refill BEFORE it writes the list buttons'
   *  pressed state, so a refill-only sheet would show the previous paragraph's
   *  list kind until the next repaint. Observing the sources' own attribute
   *  makes the order irrelevant: whichever write lands last, the row hears it.
   *
   *  One observer per sheet, attached to elements that live for the session.
   *  A mutation costs O(rows in the sheet) and nothing on a hidden sheet, so it
   *  stays off the keystroke path that `main-thread-budget` guards. */
  function watchSheetState(entry: CompactMenuItem, popover: Popover): void {
    if (typeof MutationObserver !== "function") return;
    const sources = [
      ...new Set(
        sectionCommandIds(entry.sections)
          .filter((id) => SHEET_STATE[id])
          .map((id) => elementOf(scope, SHEET_STATE[id].from))
          .filter((el): el is HTMLElement => Boolean(el)),
      ),
    ];
    if (sources.length === 0) return;
    const observer = new MutationObserver(() => {
      if (popoverIsOpen(popover)) reflectSheetState(entry.id);
    });
    for (const source of sources) {
      observer.observe(source, { attributes: true, attributeFilter: ["aria-pressed"] });
    }
  }

  function checkedOf(from: string, radio: boolean): CompactChecked {
    return checkedFrom(elementOf(scope, from)?.getAttribute("aria-pressed"), { radio });
  }

  /** Copies each source's pressed state onto the rows that mirror it. */
  function reflectSheetState(id: string): void {
    compactToolbarSlice.set(scope, (state) => {
      const view = state.menus[id];
      if (!view) return {};
      const sections = view.sections.map((section) => ({
        ...section,
        parts: section.parts.map((part) =>
          part.kind === "row"
            ? part.stateFrom
              ? { ...part, checked: checkedOf(part.stateFrom, part.radio) }
              : part
            : { ...part, items: part.items.map((item) => ({ ...item, checked: checkedOf(item.stateFrom, false) })) },
        ),
      }));
      return { menus: { ...state.menus, [id]: { ...view, sections } } };
    });
  }

  /** Rebuilds one dropdown's rows from the LIVE registry.
   *
   *  A command the registry does not answer at all is skipped; one it answers
   *  DISABLED is rendered disabled carrying its reason, never dropped — the
   *  whole point of the surface is that a user browsing it learns the editor can
   *  do this and what is missing, which an absent row cannot say.
   *
   *  Runs on every open AND on every `updateToolbar` while open, so it keeps
   *  two things the reader is holding: the value strip is reused rather than
   *  rebuilt (detaching it would blur a font-size field mid-edit), and focus
   *  goes back to the row with the same command id (a keyboard user who
   *  pressed Enter on Bold must still be on Bold when it lights up). */
  function fillMenu(entry: CompactMenuItem): void {
    const commands = registry();
    let strip: CompactMenuView["strip"] = null;
    if (entry.adopt?.length) {
      // Only if something actually arrived: a host that withheld the ribbon
      // leaves the ids unresolvable, and an empty named group announces a band
      // that is not there.
      const controls = entry.adopt.filter((control) => elementOf(scope, ADOPTED_CONTROL_IDS[control]));
      if (controls.length) strip = { labelKey: entry.adoptLabelKey!, controls };
    }
    const sections: CompactMenuSectionView[] = [];
    for (const section of entry.sections) {
      // The SAME named band the Table menu renders, from the same declaration:
      // `role="group"` with the band's translated name, and the rule between
      // bands drawn on the group's own top edge. A dropdown that showed the
      // taxonomy's bands as anonymous hairlines while the menu bar announced
      // them by name would be two answers to one question.
      const parts: CompactMenuSectionView["parts"] = [];
      let toggles: CompactMenuTogglesView | null = null;
      for (const id of section.ids) {
        const command = commands.get(id);
        if (!command) continue;
        const state = SHEET_STATE[id];
        const source = state && elementOf(scope, state.from);
        if (state?.strip && source) {
          // Docs' toggle row: the band's character toggles side by side at the
          // head of the band, each a `menuitemcheckbox` that lights up.
          if (!toggles) {
            toggles = { kind: "toggles", items: [] };
            parts.push(toggles);
          }
          toggles.items.push({
            commandId: command.id,
            stateFrom: state.from,
            icon: state.strip,
            label: command.label,
            title: command.enabled === false ? (command.disabledReason ?? titleFor(command)) : titleFor(command),
            checked: checkedOf(state.from, false),
            disabled: command.enabled === false,
          });
          continue;
        }
        const live = state && source ? state : null;
        parts.push({
          kind: "row",
          commandId: command.id,
          // The MENU label, not the palette's prefixed one: a row inside a menu
          // called Table already has that noun in front of it.
          label: entry.labels?.get(command.id) ?? command.label,
          stateFrom: live ? live.from : null,
          radio: !!live?.radio,
          checked: live ? checkedOf(live.from, !!live.radio) : "false",
          disabled: command.enabled === false,
          // `title` and not only the disabled attribute: the reason is the
          // sentence that turns a greyed row into an answer, and hover must not
          // erase it (`109` HF-118).
          title: command.enabled === false ? (command.disabledReason ?? "") : null,
        });
      }
      if (parts.length) sections.push({ nameKey: section.nameKey, parts });
    }
    const view: CompactMenuView = { id: entry.id, icon: entry.icon, labelKey: entry.labelKey, strip, sections };
    compactToolbarSlice.set(scope, (state) => ({ menus: { ...state.menus, [entry.id]: view } }));
  }

  /** What a row does when chosen. A row that SETS STATE keeps its sheet open, so
   *  the reader watches Bold light up and can take Italic next — Docs' Aa panel
   *  stays up while you toggle, for that reason. Every other row is a command,
   *  and a menu closes before its command runs: the app menu bar's `onRun`
   *  already does exactly this, and these sheets did not. On a phone that was
   *  the typed-blind comment (`109` HF-277) — Add comment focused the composer
   *  under a + sheet that stayed open across it — and the same left a Text
   *  color… picker or a dialog opening behind the sheet that launched it.
   *
   *  A command run from a closed sheet is anchored to the sheet's TRIGGER, which
   *  is still on screen, rather than to the row that has just been hidden: a
   *  popover anchored to a row with no box falls back to its own hidden ribbon
   *  button and opens at the window's top-left. */
  function activate(menu: string, id: string, el: HTMLElement, keepsOpen: boolean): void {
    if (keepsOpen) {
      runCommand(id, el);
      return;
    }
    const popover = menus.get(menu);
    popover?.close();
    runCommand(id, popover?.btn);
  }

  // ---- The align dropdown --------------------------------------------------
  // Trigger and menu are created ONCE and reused across renders: the popover
  // manager keeps a permanent reference to whatever is registered with it, so
  // registering a freshly built pair every render would leave the manager
  // holding detached nodes and dismissing the wrong surface.
  function ensureAlign(): void {
    if (alignPopover) return;
    alignPopover = definePopover("compactAlign", () => reflectAlign(currentAlign), {}, scope);
  }

  function buildAlign(entry: CompactAlignItem, commands: Map<string, CompactCommand>): void {
    ensureAlign();
    alignEntry = entry;
    const rows: CompactAlignRowView[] = [];
    for (const id of entry.ids) {
      const command = commands.get(id);
      if (!command) continue;
      rows.push({
        id,
        alignKey: ALIGN_KEY[id],
        icon: entry.icons[id],
        label: command.label,
        title: titleFor(command),
        checked: false,
      });
    }
    compactToolbarSlice.set(scope, { align: { icon: entry.icons[entry.ids[0]], label: null, rows } });
    reflectAlign(currentAlign);
  }

  /** Points the trigger at the caret's alignment and checks the matching row.
   *  Docs' align button reports the current alignment rather than a fixed
   *  icon, which is the only thing that makes one button as informative as the
   *  four it replaces. */
  function reflectAlign(align?: string | null): void {
    currentAlign = align || "start";
    const view = compactToolbarSlice.get(scope).align;
    if (!alignEntry || !view || view.rows.length === 0) return;
    const active = view.rows.find((row) => ALIGN_KEY[row.id] === currentAlign) ?? view.rows[0];
    compactToolbarSlice.set(scope, {
      align: {
        icon: active.icon,
        label: active.label,
        rows: view.rows.map((row) => ({ ...row, checked: row === active })),
      },
    });
  }

  // ---- Overflow ------------------------------------------------------------
  function ensureOverflow(): void {
    if (overflowPopover) return;
    overflowPopover = definePopover("compactOverflow", () => {}, {}, scope);
    compactToolbarSlice.set(scope, { overflow: true });
  }

  /** Folds the groups that do not fit into the "⋯" menu, right to left, so the
   *  bar never shows a horizontal scrollbar. The pinned groups go last.
   *
   *  Deliberately synchronous and measured from the live boxes: a width model
   *  computed from declared sizes drifts the moment a font or a token changes,
   *  and the ribbon learned that the hard way (its first-paint fallback face
   *  measured wider than Inter and exiled a group permanently). */
  function reflow(): void {
    if (!host || host.hidden || compactToolbarSlice.get(scope).groups.length === 0) return;
    if (overflowPopover && popoverIsOpen(overflowPopover)) closePopover(overflowPopover);
    compactToolbarSlice.set(scope, (state) => ({ folded: [], overflowShown: false, measure: state.measure + 1 }));
  }

  /** The measuring half of `reflow`, run by the bar once every group is back inline. */
  function measure(): void {
    if (!host || host.hidden) return;
    const state = compactToolbarSlice.get(scope);
    // A contextual group that is not showing takes part in nothing: it has no
    // width, and counting the GAP beside it would make the bar fold a real group
    // to make room for a group nobody can see.
    const visible = state.groups.filter((group) => !(group.contextual && !state.tableContext));
    if (visible.length === 0) return;
    const els = visible.map((group) => elementOf(scope, `compactGroup:${group.group}`));
    if (els.some((el) => !el || el.parentElement !== host)) return;
    const style = getComputedStyle(host);
    const avail =
      host.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    // An unmeasurable bar is not a narrow bar. Hidden, zero-width or mid mode
    // switch, every group would "not fit" and be exiled on no evidence at all.
    if (!(avail > 0)) return;
    const gap = parseFloat(style.columnGap) || 0;
    // MARGINS COUNT. `offsetWidth` stops at the border box, and the dividered
    // groups carry a left margin; measuring without it under-reported the bar
    // by 2px per divider, which is how "everything fits" was decided at a width
    // where the last group was in fact 8px outside the bar.
    const widths = els.map((el) => {
      const box = getComputedStyle(el!);
      return el!.offsetWidth + (parseFloat(box.marginLeft) || 0) + (parseFloat(box.marginRight) || 0);
    });
    let total = widths.reduce((sum, w) => sum + w, 0) + gap * (visible.length - 1);
    if (total <= avail + 0.5) return; // everything fits — no overflow control
    const reserve = 38; // room for the ⋯ button itself
    const moved = new Set<number>();
    for (let pass = 0; pass < 2 && total > avail - reserve; pass++) {
      for (let i = visible.length - 1; i >= 1 && total > avail - reserve; i--) {
        if (moved.has(i)) continue;
        // First pass folds only the unpinned groups; the second is the last
        // resort at a width where even B/I/U cannot stay, and it still leaves
        // the first group (undo/redo) inline.
        if (pass === 0 && visible[i].pinned) continue;
        moved.add(i);
        total -= widths[i] + gap;
      }
    }
    compactToolbarSlice.set(scope, {
      folded: visible.filter((_, i) => moved.has(i)).map((group) => group.group),
      overflowShown: moved.size > 0,
    });
  }

  let frame = 0;
  function scheduleReflow(): void {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(reflow);
  }

  /** Rebuilt on mode entry rather than kept in sync, so it cannot hold a stale
   *  reference to a command that changed. */
  function render(): void {
    if (!host) return;
    const commands = registry();
    // Put any previously adopted control back in the ribbon FIRST. Clearing the
    // host detaches them, and a detached node is not findable by id — so a
    // second render (the reload path rebuilds once the document loads) would
    // silently drop zoom, style, font and size.
    release();
    ensureOverflow();
    // The toggle-button cache holds the previous render's nodes; keeping it
    // would leave the new buttons unsynced and write state into detached ones.
    formatToggleCache.clear();
    adopting = true;
    contributing = true;
    for (const [el, list] of mounted) {
      list.push(el);
      contributed.push([list, el]);
    }
    const groups: CompactGroupView[] = [];
    for (const group of roster()) {
      const items: CompactItemView[] = [];
      for (const entry of group.items) {
        if (entry.kind === "adopt") {
          if (!elementOf(scope, ADOPTED_CONTROL_IDS[entry.control])) continue;
          items.push({ kind: "adopt", control: entry.control });
          continue;
        }
        if (entry.kind === "align") {
          buildAlign(entry, commands);
          items.push({ kind: "align" });
          continue;
        }
        if (entry.kind === "menu") {
          ensureMenu(entry);
          items.push({ kind: "menu", id: entry.id });
          continue;
        }
        const command = commands.get(entry.id);
        if (!command) continue; // the parity guard fails the build on this
        items.push(buttonView(command, entry));
      }
      if (items.length === 0) continue;
      groups.push({
        group: group.group,
        label: group.label ?? null,
        labelKey: group.labelKey ?? null,
        divider: !!group.divider,
        pinned: !!group.pinned,
        contextual: !!group.contextual,
        items,
      });
    }
    compactToolbarSlice.set(scope, (state) => ({ groups, folded: [], adoptRevision: state.adoptRevision + 1 }));
    reflow();
  }

  compactToolbarLocal(scope).hooks = {
    host,
    run: runCommand,
    activate,
    adopt,
    isAdopted,
    contribute,
    measure,
  };
  compactToolbarSlice.set(scope, { hosted: !!host });

  if (host && typeof ResizeObserver === "function") {
    new ResizeObserver(scheduleReflow).observe(host);
  } else {
    window.addEventListener("resize", scheduleReflow, { signal: scope.signal });
  }
  // The bar is measured in whatever face is available at first paint. Until
  // Inter arrives that is a fallback with wider metrics, so the groups measure
  // wider than they will ever be drawn — enough to fold a group that in fact
  // fits. Re-decide when the real metrics are in. (The ResizeObserver cannot
  // save us: the bar stays exactly as wide as the window.)
  if (document.fonts?.ready) document.fonts.ready.then(scheduleReflow).catch(() => {});
  // And when the chrome itself changes size: the groups are rem, so a
  // `--chrome-scale` or browser-font change moves them while the bar's width
  // stands still (HF-413).
  onChromeScaleChange(scheduleReflow);

  // The compact chrome's OTHER phone surface: its menu bar, behind the header's
  // menus button (`menu_sheet.mjs`, docs/148 §5.3b). It is the same `isPhone`
  // this bar renders by, which is the reason it is wired here — the two halves
  // of the phone's compact chrome answer one question about the rung. Built
  // after `createMenuBar`, which `main.js` runs first, so the sheet's listener
  // on the menu hears a click after the row's own has run the command.
  const menuSheet = createMenuSheet({
    trigger: elementOf(scope, "appMenusBtn"),
    bar: elementOf(scope, "appMenuBar"),
    popover: elementOf(scope, "appMenuPopover"),
    isPhone,
  });

  /** Shows or hides the contextual group(s). Called from the one toolbar sync,
   *  which already knows whether the caret is in a table; re-laying out only on
   *  a CHANGE keeps a caret move inside a table free. */
  function setTableContext(inTable: boolean): void {
    if (tableContext === !!inTable) return;
    tableContext = !!inTable;
    compactToolbarSlice.set(scope, { tableContext });
    if (compactToolbarSlice.get(scope).groups.some((group) => group.contextual)) scheduleReflow();
  }

  return { render, release, reflectAlign, reflow, scheduleReflow, setTableContext, menuSheet };
}
