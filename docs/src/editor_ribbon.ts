// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The ribbon's own chrome: the compact and ribbon view toggle, the Home tab's
// clipboard and Styles gallery, named-style edits, the confirmation dialog, and
// collapsing groups that do not fit into the overflow menu. Moved out of
// `main.js` unchanged (docs/177); it reaches the rest of the editor only
// through the context `ed`.
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { RECOMMENDED_STYLES, caretContexts, offeredStyleNames, styleMenuGroups } from "./style_picker";
import type { CaretContextInput } from "./style_picker";
import { styleDisplayName } from "./style_names";
import { applyStylePreview } from "./style_preview";
import { createConfirmDialog } from "./confirm_dialog";
import { createNamePrompt } from "./name_dialog";
import { closePopover, type Popover } from "./popover_manager";
import { groupsToOverflow } from "./ribbon_overflow";
import { readPref, writePref } from "./prefs";
import { onChromeScaleChange } from "./chrome_scale";
import { reflectControl } from "./control_state";
import { defineLocal, defineSlice, elementOf, type DocsScope, useSlice } from "./scope";

export interface EditorRibbonPosition {
  node: string;
  offset: number;
}

export interface EditorRibbonSelection {
  anchor: EditorRibbonPosition;
  focus: EditorRibbonPosition;
}

export type EditorRibbonToolbarThunk = (
  startNode: string,
  startOffset: number,
  endNode: string,
  endOffset: number,
) => EditResult;

/** One group of the Styles menu's rows: its heading, when the menu shows one, and the style names under it. */
export interface StylesMenuGroup {
  readonly heading: string | null;
  readonly names: readonly string[];
}

/** What the ribbon's own band renders: whether it is collapsed to its tab strip. */
export const ribbonSlice = defineSlice("ribbon", () => ({ collapsed: false, toggled: false }));

/** What the Styles menu renders: its groups of rows, the search typed into it, the caret's style (ticked), whether
 *  nothing matched, and a generation that moves whenever the rows must be drawn afresh (their previews changed). */
export const stylesMenuSlice = defineSlice("stylesMenu", () => ({
  groups: [] as readonly StylesMenuGroup[],
  query: "",
  active: "",
  synced: false,
  empty: false,
  generation: 0,
}));

/** What `#stylesTrigger` and its label render for the caret's style, once `syncStylesGalleryActive` has run:
 *  `data-active-style`, `is-placeholder`, its `aria-label` and the label's words. Before that, null, and the trigger
 *  reads as its markup wrote it. */
export function useStylesTrigger(): { activeStyle: string; placeholder: boolean; label: string; text: string } | null {
  const synced = useSlice(stylesMenuSlice, (state) => state.synced);
  const active = useSlice(stylesMenuSlice, (state) => state.active);
  if (!synced) return null;
  return {
    activeStyle: active,
    placeholder: !active,
    label: active ? `Paragraph style: ${styleDisplayName(active)}` : "Paragraph style",
    text: styleDisplayName(active || "Normal"),
  };
}

/** What the ribbon's components call back into: set by `createRibbon` for its document. */
export const ribbonHooks = defineLocal("ribbonHooks", () => ({
  toggleOverflow: (): void => {},
  toggleRibbonView: (): void => {},
  chooseStyle: (_name: string): void => {},
  previewStyle: (_label: HTMLElement, _name: string): void => {},
  searchStyles: (_query: string): void => {},
}));

/** What the ribbon's own chrome reads and calls on the editor context. */
export interface EditorRibbonEd {
  readonly scope: DocsScope;
  ribbonViewCollapsed: boolean;
  readonly doc: WasmDocument | null;
  readonly selection: EditorRibbonSelection | null;
  readonly runningEditBand: string | null;
  readonly pagesEl: HTMLElement;
  readonly stylesPopover: Popover;
  readonly currentName: string | null;
  readonly ribbonPanels: HTMLElement[];
  paste(): unknown;
  cut(): unknown;
  copySelection(): unknown;
  openFind(options: { replace?: boolean }): unknown;
  runToolbarEdit(
    thunk: EditorRibbonToolbarThunk,
    opts?: { allowInSuggesting?: boolean; paragraphLevel?: boolean },
  ): Promise<void>;
  focusEditorSurface(): void;
  syncRibbonTabStops(): void;
  documentIsDirty(): boolean;
  populateStyles(): void;
  updateToolbar(): void;
  setStatus(text: string, kind?: string): void;
}

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createRibbon(ed: EditorRibbonEd) {
  const scope = ed.scope;
  const hooks = ribbonHooks(scope);
  // --- Compact ↔ ribbon view toggle (collapse/expand the band) -----------------


  /** Collapses the ribbon to just its tab strip (compact view) or expands it back
   *  to the full band, persisting the choice. */
  function setRibbonCollapsed(collapsed: boolean) {
    ed.ribbonViewCollapsed = collapsed;
    ribbonSlice.set(scope, { collapsed, toggled: true });
    writePref("misty-docs.ribbonCollapsed", collapsed ? "1" : "0");
    if (!collapsed && typeof scheduleRibbonOverflow === "function") scheduleRibbonOverflow();
  }

  hooks.toggleRibbonView = () => setRibbonCollapsed(!ed.ribbonViewCollapsed);
  if (readPref("misty-docs.ribbonCollapsed") === "1") setRibbonCollapsed(true);

  // --- Home ribbon: Clipboard, Styles gallery, overflow, tooltips (docs/64) ----
  // The Home band mirrors template.png. Every control below maps to a real,
  // working misty-docs action; nothing is a placeholder (docs/64 "no dead controls").

  const pasteBtn = elementOf<HTMLButtonElement>(scope, "pasteBtn")!;
  const cutBtn = elementOf<HTMLButtonElement>(scope, "cutBtn")!;
  const copyBtn = elementOf<HTMLButtonElement>(scope, "copyBtn")!;
  const replaceBtn = elementOf<HTMLButtonElement>(scope, "replaceBtn")!;
  // Clipboard buttons reuse the exact clipboard actions the command palette and
  // keyboard already invoke (`paste`/`cut`/`copySelection`), so they are never a
  // second code path. Replace opens the same Find & Replace panel on its replace field.
  pasteBtn.addEventListener("click", () => { ed.paste(); });
  cutBtn.addEventListener("click", () => { ed.cut(); });
  copyBtn.addEventListener("click", () => { ed.copySelection(); });
  replaceBtn.addEventListener("click", () => { if (!replaceBtn.disabled) ed.openFind({ replace: true }); });

  // The Styles control — the ONE control the band offers for paragraph styles (docs/115).
  // It replaces three: a `#paragraphStyle` select listing every style in the document
  // flat, this strip, and a "▾" popover listing every style again. Word puts a curated
  // Quick Styles gallery in the ribbon and the full list in a pane; Docs offers six named
  // styles and nothing else. So the band offers a SHORT list and the full stylesheet stays
  // reachable off it — the palette's `Style: <name>` rows and Paragraph properties ▸ Style.
  // Import, cascade, layout, render and round-trip are untouched: this is what is offered
  // for AUTHORING, not what is supported.
  const stylesTrigger = elementOf(scope, "stylesTrigger")!;
  const stylesMenu = elementOf(scope, "stylesMenu")!;
  const stylesMenuInput = elementOf<HTMLInputElement>(scope, "stylesMenuInput")!;

  // Styles the document is USING, offered alongside the recommended ones — otherwise
  // opening a file whose paragraphs use `Quotation` leaves the user unable to see or
  // re-apply it. Word adds in-use styles to its gallery too. This is what the CHROME
  // observed (styles the caret visited, plus ones applied this session), not a document
  // scan: there is no `stylesInUse()` on the engine and walking every paragraph from JS
  // is O(n) in document size, which docs/107 §4 forbids. Pruned on document load.
  const stylesInUse = new Set<string>();

  /** The paragraph style at the caret. The deleted select held this; the active card
   *  and `#stylesTrigger`'s label and `data-active-style` hold it now. */
  let activeParagraphStyle = "";

  hooks.previewStyle = (label, name) => applyStylePreview(label, name, (style) => ed.doc?.stylePreview?.(style), scope);
  hooks.chooseStyle = (name) => {
    ed.runToolbarEdit((a, b, c, d) => ed.doc!.setParagraphStyle(a, b, c, d, name), { paragraphLevel: true });
    closePopover(ed.stylesPopover);
    // Back to the document, as Word and Docs do after a style pick and as
    // `chooseFont` already does.
    ed.focusEditorSurface();
  };
  hooks.searchStyles = (query) => renderStylesGallery(query);

  /** What `listStyles()` last reported, and `RECOMMENDED_STYLES` ∩ that — both resolved
   *  once per registry change, not per caret move: `offeredStyles` is on the
   *  per-keystroke path, and matching 15 names case-insensitively against every defined
   *  style there would be O(15n) a keystroke. */
  let definedStyles = new Set<string>();
  let recommendedHere: string[] = [];

  /** The suggested group, narrowed to WHERE THE CARET IS. The rule itself is
   *  `offeredStyleNames`; this is only the question "where are we". */
  function offeredStyles() {
    return offeredStyleNames({
      recommended: recommendedHere,
      inUse: stylesInUse,
      defined: definedStyles,
      active: activeParagraphStyle,
      contexts: caretContexts(caretStyleContext()),
    });
  }

  /** The caret's surroundings, as the style list cares about them. Every signal
   *  is one the toolbar already reads on the same refresh, so this adds no
   *  per-keystroke engine work. */
  function caretStyleContext(): CaretContextInput {
    const node = ed.selection?.focus?.node;
    if (!ed.doc || !node) return {};
    let story = "body";
    if (ed.runningEditBand === "header" || ed.runningEditBand === "footer") story = ed.runningEditBand;
    let inTable = false;
    let listKind = "";
    try {
      inTable = ed.doc.inTable(node);
      listKind = ed.doc.listStyleAt(node) || "";
    } catch {
      // A node the engine no longer has (mid-edit) is not a context; the
      // general list is still correct, just not narrowed.
    }
    return { story, inTable, listKind };
  }

  /** Rebuilds the option rows, but only when the offered set actually changed. This is
   *  on the per-keystroke path (`updateToolbar` runs on every caret move and the offered
   *  set depends on the caret's style), so rebuilding unconditionally would re-resolve a
   *  preview per option per keystroke — and would tear the menu out from under a pointer
   *  while it is open. */
  function renderStylesGallery(query?: string) {
    if (query !== undefined) stylesMenuSlice.set(scope, { query });
    const { suggested, rest } = styleMenuGroups({
      suggested: offeredStyles(),
      defined: definedStyles,
      query: stylesMenuSlice.get(scope).query,
    });
    const groups: StylesMenuGroup[] = [];
    // The split is the point: "what you probably want here" and "what this
    // document has" mean different things, and Word's Styles pane makes the
    // same one with its Recommended / All filter.
    if (suggested.length) groups.push({ heading: rest.length ? "Suggested" : null, names: suggested });
    if (rest.length) groups.push({ heading: suggested.length ? "All styles" : null, names: rest });
    stylesMenuSlice.set(scope, { groups, empty: suggested.length + rest.length === 0 });
  }

  /** Rebuilds the menu for a (re)loaded document or a changed style registry. The
   *  full stylesheet is NOT put on the band (docs/115 §5). */
  function buildStylesGallery(styles: string[]) {
    definedStyles = new Set(styles);
    // Matched case-insensitively, so `body text` from an ODT package still counts.
    const byName = new Map(styles.map((s) => [s.toLowerCase(), s] as const));
    recommendedHere = RECOMMENDED_STYLES.map((s) => byName.get(s.toLowerCase())).filter(Boolean) as string[];
    // A style remembered from the previous document is not in use in this one, and a
    // name that no longer exists cannot be applied.
    for (const name of [...stylesInUse]) if (!definedStyles.has(name)) stylesInUse.delete(name);
    // Force the rebuild `renderStylesGallery` skips when the offered NAMES are
    // unchanged: "Update <style> to match selection" changes a DEFINITION, not a name,
    // and the rows would keep previewing the old one. `ribbon-home` caught that.
    stylesMenuSlice.set(scope, (state) => ({ query: "", generation: state.generation + 1 }));
    renderStylesGallery();
    syncStylesGalleryActive();
  }

  /** Puts the caret's style on the trigger, ticks it in the menu, and publishes it
   *  on the control so the chrome has one answer to "what style is the caret in".
   *
   *  The trigger's LABEL is the whole of what the deleted 14-entry select
   *  contributed that the card gallery did not: a control that says, without being
   *  opened, which style you are in. Docs does exactly this. */
  function syncStylesGalleryActive() {
    const active = activeParagraphStyle;
    // A style outside the offered six is still shown on the trigger — it is what
    // the caret is in, and a control reporting something else is worse than one
    // reporting a style it cannot re-offer. `offeredStyles` gives it a slot anyway.
    stylesMenuSlice.set(scope, { active, synced: true });
    // The band owns exactly one Tab stop across everything it holds. Re-assert that
    // after the control publishes its own, or the band grows a second one on every
    // caret move — which is precisely how it came to have three.
    ed.syncRibbonTabStops();
  }

  /** Records the style at the caret and keeps the offered set in step. A style the caret
   *  visits is one the document is using, so it joins `stylesInUse` and stays offered
   *  after the caret leaves. */
  function reflectParagraphStyle(name: string | null | undefined) {
    activeParagraphStyle = name || "";
    if (activeParagraphStyle) stylesInUse.add(activeParagraphStyle);
    renderStylesGallery();
    syncStylesGalleryActive();
  }

  // --- Named-style edits: update-from-selection and create-from-selection ------
  // Word's two core Styles verbs, both routed through the same engine op
  // (`SetStyleDefinition`): "Update <Style> to match selection" mutates the style
  // definition so every paragraph using it reflows; "Create a style" adds a new
  // paragraph style (based on the current one) and applies it. Both rebuild the
  // gallery previews and dropdowns from the (now changed) style registry.
  // Both name cards go through ONE contract (`name_dialog.mjs`): the staged-result
  // dance that keeps Escape from leaving the promise pending is subtle enough that
  // a second copy of it is a second place for that bug to live.
  const styleNamePrompt = createNamePrompt({
    fallbackFocus: () => ed.pagesEl,
    ids: {
      dialog: "styleNameDialog",
      input: "styleNameInput",
      confirm: "styleNameConfirm",
      cancel: "styleNameCancel",
      close: "styleNameClose",
    },
    scope,
  });

  /** Opens the create-style dialog and resolves to the entered name, or null if
   *  cancelled. */
  function promptStyleName() {
    return styleNamePrompt.prompt("");
  }

  // ---- Confirmation ----------------------------------------------------------
  // The application's single yes/no question, in `confirm_dialog.mjs`. Why it is
  // never `window.confirm`, and why the answer is staged rather than resolved
  // directly, are both recorded there.
  const confirmDialogUi = createConfirmDialog({ fallbackFocus: () => ed.pagesEl });
  const confirmModal = (options: Parameters<typeof confirmDialogUi.ask>[0]) => confirmDialogUi.ask(options);

  /** Gate for anything that replaces the open document. Returns true when it is
   *  safe to proceed. Reads `documentIsDirty()` — the engine revision watermark,
   *  which fails dirty — so this and the beforeunload guard can never disagree
   *  about whether work would be lost (docs/104 T-14: one dirty signal, one
   *  reader). */
  async function confirmDiscardIfEdited() {
    if (!ed.documentIsDirty()) return true;
    return confirmModal({
      title: "Discard unsaved changes?",
      message: `Opening another file replaces “${ed.currentName || "this document"}”. Your edits have not been saved and there is no copy of them anywhere else.`,
      confirmLabel: "Discard and open",
      cancelLabel: "Keep editing",
      note: "Save the .docx first to keep your work.",
      icon: "warning",
    });
  }

  /** The paragraph style applied at the caret, or "" when none — the target of
   *  "Update to match selection" and the base for a new style. */
  function currentParagraphStyleName() {
    if (!ed.doc || !ed.selection) return "";
    try {
      return ed.doc.paragraphStyleAt(ed.selection.focus.node) || "";
    } catch {
      return "";
    }
  }

  /** Redefines paragraph style `name` to match the selection (Word's "Update
   *  <Style> to Match Selection"). Every paragraph using it reflows. */
  async function updateStyleFromSelection(name: string) {
    if (!ed.doc || !name) return;
    await ed.runToolbarEdit((a, b, c, d) => ed.doc!.updateStyleFromSelection(a, b, c, d, name));
    ed.populateStyles();
    ed.updateToolbar();
    ed.setStatus(`Updated “${styleDisplayName(name)}” to match the selection`);
  }

  /** Creates a new paragraph style from the selection and applies it (Word's
   *  "Create a Style"). Prompts for the name; refuses duplicates via the engine. */
  async function createStyleFromSelection() {
    if (!ed.doc || !ed.selection) return;
    const name = await promptStyleName();
    if (!name) return;
    const exists = ed.doc!.listStyles().some((s) => s.toLowerCase() === name.toLowerCase());
    if (exists) {
      ed.setStatus(`A style named “${name}” already exists`, "error");
      return;
    }
    await ed.runToolbarEdit((a, b, c, d) => ed.doc!.createStyleFromSelection(a, b, c, d, name));
    ed.populateStyles();
    ed.updateToolbar();
    ed.setStatus(`Created style “${name}”`);
  }

  // --- Ribbon overflow: collapse groups that don't fit into a "⋯" menu ---------
  const ribbonBodyEl = elementOf(scope, "ribbonBody");
  const ribbonOverflowBtn = elementOf(scope, "ribbonOverflowBtn");
  const ribbonOverflowMenu = elementOf(scope, "ribbonOverflowMenu");
  // Canonical group order per panel, captured before any group is relocated.
  const ribbonPanelGroups = new Map(
    ed.ribbonPanels.map((p) => [p, [...p.querySelectorAll<HTMLElement>(":scope > .rgroup")]] as const),
  );

  function closeRibbonOverflow({ restoreFocus = false }: { restoreFocus?: boolean } = {}) {
    if (!ribbonOverflowMenu) return;
    ribbonOverflowMenu.hidden = true;
    reflectControl(ribbonOverflowBtn, { expanded: false }, scope);
    if (restoreFocus) ribbonOverflowBtn?.focus();
  }

  /** Reflows the active ribbon panel: groups that don't fit move into the "⋯"
   *  overflow menu so the ribbon never shows a horizontal scrollbar. */
  function updateRibbonOverflow() {
    if (!ribbonBodyEl || !ribbonOverflowBtn || !ribbonOverflowMenu) return;
    closeRibbonOverflow();
    // Restore every group to its home panel in canonical order before measuring.
    for (const [panel, groups] of ribbonPanelGroups) {
      for (const group of groups) panel.appendChild(group);
    }
    ribbonOverflowMenu.replaceChildren();
    reflectControl(ribbonOverflowBtn, { hidden: true }, scope);
    const active = ed.ribbonPanels.find((p) => !p.hidden);
    if (!active) return;
    const groups = ribbonPanelGroups.get(active) || [];
    const style = getComputedStyle(active);
    const avail =
      active.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    // An unmeasurable band is not a narrow band. If the panel is display:none or
    // zero-width (mode switch mid-flight, ribbon collapsed, first paint), every
    // unpinned group would "not fit" and be exiled to the overflow menu on no
    // evidence at all. Leave the inline composition alone and wait to be called
    // again once there is a width to measure against.
    if (!(avail > 0)) return;
    const widths = new Map(groups.map((group) => [group, group.offsetWidth] as const));
    const total = groups.reduce((sum, group) => sum + widths.get(group)!, 0);
    if (total <= avail + 0.5) return; // everything fits — no overflow control
    // Reserve room for the ⋯ button. Clipboard, Editing, and Mode are persistent
    // anchors; relocate the other groups from right to left until the inline set
    // fits. Mode can fall back to the footer at very small widths.
    const moved = groupsToOverflow({
      groups,
      widthOf: (group: HTMLElement) => widths.get(group)!,
      avail,
      reserve: 44,
      isPinned: (group: HTMLElement) => group.hasAttribute("data-ribbon-pinned"),
      isLastResort: (group: HTMLElement) => group.dataset.group === "clipboard",
    });
    for (const group of groups) if (moved.includes(group)) ribbonOverflowMenu.appendChild(group);
    reflectControl(ribbonOverflowBtn, { hidden: false }, scope);
  }

  let ribbonOverflowFrame = 0;
  function scheduleRibbonOverflow() {
    cancelAnimationFrame(ribbonOverflowFrame);
    ribbonOverflowFrame = requestAnimationFrame(() => {
      updateRibbonOverflow();
      ed.syncRibbonTabStops();
    });
  }

  if (ribbonOverflowBtn && ribbonOverflowMenu) {
    // The menu is fixed-positioned and lives on <body> so the ribbon's
    // `overflow:hidden` never clips the dropdown.
    scope.body.appendChild(ribbonOverflowMenu);
    const positionOverflowMenu = () => {
      const rect = ribbonOverflowBtn.getBoundingClientRect();
      const mw = ribbonOverflowMenu.offsetWidth;
      const left = Math.max(6, Math.min(rect.right - mw, window.innerWidth - mw - 6));
      const top = Math.round(rect.bottom + 4);
      ribbonOverflowMenu.style.left = `${Math.round(left)}px`;
      ribbonOverflowMenu.style.top = `${top}px`;
      ribbonOverflowMenu.style.maxHeight = `${Math.max(120, window.innerHeight - top - 6)}px`;
    };
    hooks.toggleOverflow = () => {
      const open = ribbonOverflowMenu.hidden;
      ribbonOverflowMenu.hidden = !open;
      reflectControl(ribbonOverflowBtn, { expanded: open }, scope);
      if (open) {
        positionOverflowMenu();
        requestAnimationFrame(() => {
          ribbonOverflowMenu.querySelector<HTMLElement>(
            'button:not(:disabled), select:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])',
          )?.focus();
        });
      }
    };
    document.addEventListener("pointerdown", (e) => {
      if (ribbonOverflowMenu.hidden) return;
      const target = e.target as Node | null;
      if (ribbonOverflowMenu.contains(target) || ribbonOverflowBtn.contains(target)) return;
      closeRibbonOverflow();
    }, { signal: scope.signal });
    ribbonOverflowMenu.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      closeRibbonOverflow({ restoreFocus: true });
    });
    if (typeof ResizeObserver === "function" && ribbonBodyEl) {
      new ResizeObserver(scheduleRibbonOverflow).observe(ribbonBodyEl);
    } else {
      window.addEventListener("resize", scheduleRibbonOverflow, { signal: scope.signal });
    }
    // The band is measured in whatever face is available at first paint. Until
    // Inter arrives that is a fallback with wider metrics, so the groups measure
    // wider than they will ever actually be drawn — enough, on a 1280px Home
    // band with about 55px of slack, to exile Styles to the overflow menu. The
    // ResizeObserver above cannot save us: `.ribbon-body` stays exactly as wide
    // as the viewport, so swapping the face resizes the GROUPS without ever
    // resizing the observed element, and the wrong decision stood permanently.
    // Re-decide when the real metrics are in.
    if (document.fonts?.ready) document.fonts.ready.then(scheduleRibbonOverflow).catch(() => {});
    // The same blind spot for the chrome's own size: the groups are rem, so a
    // `--chrome-scale` or browser-font change resizes them without resizing the
    // band (HF-413). Re-decide on the root, not on the band.
    onChromeScaleChange(scheduleRibbonOverflow);
  }

  return {
    buildStylesGallery, confirmDiscardIfEdited, confirmModal, copyBtn, createStyleFromSelection,
    currentParagraphStyleName, cutBtn, pasteBtn, reflectParagraphStyle, renderStylesGallery,
    replaceBtn, ribbonBodyEl, ribbonOverflowBtn, ribbonOverflowMenu, scheduleRibbonOverflow,
    setRibbonCollapsed, stylesMenu, stylesMenuInput, stylesTrigger, syncStylesGalleryActive,
    updateRibbonOverflow, updateStyleFromSelection,
  };
}
