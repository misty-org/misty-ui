// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The dock manager (`docs/184` D4 as amended 2026-11-06, PROPOSAL D-10;
// `docs/109` UX-055, audit DIALOGS-01/02/04/05).
//
// ONE SLOT PER SIDE. Word's task panes share one dock, ONLYOFFICE's RightMenu is
// one panel whose content changes, and Google Docs shows one panel per edge: in
// all three, opening a pane replaces the pane already on that side, and the page
// is never pushed off the screen. Before this module the rule was written pair
// by pair (the outline closed Pages, the add-in panel closed the comments, the
// version panel closed the comments) and four panels had no rule at all, so at
// 1280px Pages + Version history + Paragraph properties + Symbol stood side by
// side and no part of the page was visible (DIALOGS-01, P0).
//
// THE MECHANISM IS A CHOKE POINT, NOT A CONVENTION. Every panel in this editor
// opens by clearing its `hidden` attribute, from a dozen call sites (rail,
// ribbon, menus, palette, shortcuts, host commands, the properties tabs). Rather
// than asking each of them to call a `dock.open()` (and finding the thirteenth
// later), the manager watches `hidden` on every registered panel. When one
// becomes visible it closes whatever else is visible on its side, through that
// panel's OWN close control — so the closing panel's rail button, its state and
// its cleanup run exactly as if the person had pressed its ×. A MutationObserver
// callback is a microtask: the two panels are never painted side by side.
//
// FOCUS. The manager records the invoker when a panel opens (the last focused
// control outside the dock, or the editor when the panel was opened from the
// palette, a menu or a shortcut), closes the panel on Escape from anywhere
// inside it, and returns focus to the invoker — or to the editor when the
// invoker is gone. A panel that closes while it holds focus never leaves the
// focus on `<body>` (DIALOGS-05).
//
// WIDTH. Each side has one width, default 20rem, resizable 17.5–30rem on the
// panel's inner edge, remembered on this device (DIALOGS-04). The width is a
// rem custom property on the root (`--dock-w-left` / `--dock-w-right`), so it
// grows with the fluid root like the rest of the chrome. The add-in panel keeps
// its own splitter and width (`plugin_panel_width.mjs`, `docs/183` §21) but
// takes the right slot like every other right panel.
//
// THE COMMENT COLUMN is in the right slot too: it is displaced by a right panel
// and comes back when that panel closes, as Docs' margin comments do when its
// side panel closes. That also takes the comment gutter out of the page stack
// while a right panel is open, which is what made the page scroll sideways under
// a right panel (DIALOGS-02).
//
// Complexity: O(panels) per `hidden` change (a dozen elements); nothing here
// reads the document.
import { editorSignal } from "./dom_root";
import { currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";
import { setRootAttribute, setRootStyle } from "./root_state";

/** Width bounds, in rem (chrome is rem, `docs/184` D8). */
export const DOCK_WIDTH = Object.freeze({ min: 17.5, default: 20, max: 30, step: 1, bigStep: 4 });

/** Panels docked LEFT (navigation, `docs/184` D4). Everything else is right. */
export const LEFT_PANELS: readonly string[] = Object.freeze(["outlinePanel", "pagesPanel"]);

export type DockSide = "left" | "right";

const KEY = (side: DockSide) => `misty-docs.dock.${side}.width`;

/** `width` (rem) held within the bounds; anything not finite is the default. Pure. */
export function clampDockWidth(width: unknown): number {
  const n = Number(width);
  if (width === null || width === "" || !Number.isFinite(n)) return DOCK_WIDTH.default;
  return Math.min(DOCK_WIDTH.max, Math.max(DOCK_WIDTH.min, Math.round(n * 8) / 8));
}

export interface DockWidthKeyOptions {
  width: number;
  side: DockSide;
  rtl?: boolean;
  shift?: boolean;
}

/** The width a key press on a side's splitter asks for, or null. The splitter is
 *  on the panel's INNER edge, so the arrow pointing away from the panel widens
 *  it: ← widens a right panel, → widens a left one (mirrored in RTL). Pure. */
export function dockWidthForKey(key: string, { width, side, rtl = false, shift = false }: DockWidthKeyOptions): number | null {
  const step = shift ? DOCK_WIDTH.bigStep : DOCK_WIDTH.step;
  const outward = (side === "right") !== rtl ? "ArrowLeft" : "ArrowRight";
  const inward = outward === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
  if (key === outward) return clampDockWidth(width + step);
  if (key === inward) return clampDockWidth(width - step);
  if (key === "Home") return DOCK_WIDTH.min;
  if (key === "End") return DOCK_WIDTH.max;
  return null;
}

/** The side a panel docks on. Pure. */
export function dockSide(panel: HTMLElement | null | undefined): DockSide | null {
  if (!panel) return null;
  if (panel.dataset?.dock === "left" || panel.dataset?.dock === "right") return panel.dataset.dock as DockSide;
  return LEFT_PANELS.includes(panel.id) ? "left" : "right";
}

/** Of the panels visible on one side, the one to keep: the one just opened.
 *  When several opened in the same tick, the one holding focus, else the last in
 *  document order (the most recently appended). Pure over its inputs. */
export function survivorOf(visible: HTMLElement[], opened: Set<HTMLElement>, focused: Element | null): HTMLElement | null {
  const fresh = visible.filter((p) => opened.has(p));
  const pool = fresh.length ? fresh : visible;
  return pool.find((p) => focused && p.contains(focused)) ?? pool[pool.length - 1] ?? null;
}

function loadWidth(side: DockSide, view: Window): number | null {
  try {
    const raw = view.localStorage?.getItem(KEY(side)) ?? view.localStorage?.getItem(`opendoc.dock.${side}.width`);
    return raw === null || raw === undefined ? null : clampDockWidth(raw);
  } catch {
    return null;
  }
}

function saveWidth(side: DockSide, width: number | null, view: Window): void {
  try {
    if (width === null) { view.localStorage?.removeItem(KEY(side)); view.localStorage?.removeItem(`opendoc.dock.${side}.width`); }
    else view.localStorage?.setItem(KEY(side), String(width));
  } catch {
    /* storage refused: the width lasts as long as the page */
  }
}

/** What the splitters render: each side's width, and the panels that carry one (`DockHandles`). */
export const dockSlice = defineSlice("dock", () => ({
  widths: { left: DOCK_WIDTH.default, right: DOCK_WIDTH.default } as Readonly<Record<DockSide, number>>,
  handles: [] as readonly HTMLElement[],
}));

/** The manager's own handlers, for the splitters it renders. */
export const dockHooks = defineLocal("dockHooks", () => ({
  setWidth: null as ((side: DockSide, rem: number, remember?: boolean) => void) | null,
  saveWidth: null as ((side: DockSide, width: number | null) => void) | null,
  rtl: (() => false) as () => boolean,
  remPx: (() => 16) as () => number,
}));

import type { SavedReview } from "./editor_review_decisions";

export type DockDisplacedReview = SavedReview;

export interface DockManagerEd {
  reviewSidebar: HTMLElement | null;
  toggleReview?: (open: boolean) => void;
  displaceReview?: () => DockDisplacedReview | null;
  restoreReview?(saved: DockDisplacedReview | null): void;
  reviewSidebarPreference: boolean | null;
  reanchorPageOverlays?: () => void;
  focusEditorSurface?: () => void;
  viewportEl?: HTMLElement | null;
}

export interface DockManagerOptions {
  doc?: Document;
  view?: Window & typeof globalThis;
}

export interface DockManager {
  panels: () => HTMLElement[];
  visible: (side?: DockSide) => HTMLElement[];
  close: (panel: HTMLElement, options?: { displaced?: boolean }) => void;
  width: (side: DockSide) => number;
  setWidth: (side: DockSide, rem: number, remember?: boolean) => void;
}

/**
 * Starts the manager. `ed` is the editor context (docs/177); the manager needs
 * `reviewSidebar`, `toggleReview`, `displaceReview`, `restoreReview`,
 * `reviewSidebarPreference`, `reanchorPageOverlays` and `focusEditorSurface`
 * from it.
 *
 * @returns {{ panels: () => HTMLElement[], visible: (side?: string) => HTMLElement[], close: (panel: HTMLElement) => void, width: (side: string) => number, setWidth: (side: string, rem: number) => void }}
 */
export function startDockManager(ed: DockManagerEd, { doc = document, view = window }: DockManagerOptions = {}): DockManager | null {
  const scope = currentScope();
  const workarea = elementOf(scope, "workarea");
  if (!workarea) return null;
  const root = scope.html;
  const signal = editorSignal();

  /** Every dock panel in the product: the work area's side panels (including the
   *  object inspector and the chart panel, built at runtime) and the comment
   *  column. Read live, so a panel added later is managed without registering. */
  const panels = (): HTMLElement[] => {
    const list = [...workarea.querySelectorAll<HTMLElement>(":scope > .side-panel")];
    if (ed.reviewSidebar) list.push(ed.reviewSidebar);
    return list;
  };
  const isShown = (p: HTMLElement) => !p.hidden && p.isConnected;
  const visible = (side?: DockSide) => panels().filter((p) => isShown(p) && (!side || dockSide(p) === side));

  // ---- Closing a panel through its own control ------------------------------
  /** The panel's own close button: the last `.panel-close` that belongs to it
   *  and is not a menu button (the add-in panel's ⋯ shares the class). */
  const closeButtonOf = (panel: HTMLElement): HTMLButtonElement | null =>
    [...panel.querySelectorAll<HTMLButtonElement>(".panel-close")]
      .filter((b) => !b.hasAttribute("aria-haspopup") && b.closest(".side-panel") === panel)
      .pop() ?? null;

  /** The comment column as a right panel found it — its preference, the open
   *  card and the composer with its typed text (`displaceReview`) — so it comes
   *  back exactly as it was when that panel closes. `undefined` = not displaced. */
  let displacedReview: DockDisplacedReview | null | undefined;

  function close(panel: HTMLElement, { displaced = false }: { displaced?: boolean } = {}): void {
    if (!isShown(panel)) return;
    if (panel === ed.reviewSidebar) {
      // Displacement is NOT the person closing the column: `toggleReview(false)`
      // would end the composer and send focus to the rail's Comments button.
      // A displaced column keeps everything, and focus stays where it was.
      if (displaced && ed.displaceReview) {
        // A second displacement (one right panel replacing another) keeps the
        // state saved by the first: the column was already hidden then.
        const saved = ed.displaceReview();
        if (displacedReview === undefined) displacedReview = saved;
      } else {
        ed.toggleReview?.(false);
      }
      // The column hides on its next render; hide it now so the slot is free in
      // this tick, not one frame later.
      panel.hidden = true;
      ed.viewportEl?.classList.remove("has-review-sidebar");
      return;
    }
    const button = closeButtonOf(panel);
    if (button && !button.disabled) button.click();
    if (isShown(panel)) panel.hidden = true;
  }

  // ---- Invoker tracking -----------------------------------------------------
  const inDock = (el: Element | null | undefined) => !!el && panels().some((p) => p.contains(el));
  /** Surfaces that are transient: a control inside one is not an invoker to
   *  return to, because it is gone by the time the panel closes. */
  const TRANSIENT = ".cmd-palette, [role='menu'], .app-menu-popover, .dialog-overlay, .context-menu, .menu-sheet";
  let lastOutside: HTMLElement | null = null;
  doc.addEventListener(
    "focusin",
    (event) => {
      const el = event.target;
      if (!(el instanceof view.HTMLElement) || inDock(el)) return;
      lastOutside = el.closest(TRANSIENT) ? null : el;
    },
    { capture: true, signal },
  );
  /** panel → the element to return focus to. */
  const invokers = new WeakMap<HTMLElement, HTMLElement | null>();
  const usable = (el: HTMLElement | null | undefined): el is HTMLElement =>
    !!el && el.isConnected && !(el as HTMLButtonElement).disabled && el.getClientRects().length > 0 && !inDock(el) && el !== doc.body;
  function returnFocus(panel: HTMLElement): void {
    const back = invokers.get(panel);
    if (usable(back)) back.focus({ preventScroll: true });
    else ed.focusEditorSurface?.();
  }

  // ---- The slot rule --------------------------------------------------------
  let known = new Set(panels().filter(isShown));
  let reconciling = false;
  function reconcile(): void {
    if (reconciling) return;
    reconciling = true;
    try {
      const now = panels().filter(isShown);
      const opened = new Set(now.filter((p) => !known.has(p)));
      const closed = [...known].filter((p) => !now.includes(p));
      for (const panel of opened) {
        // Who to give focus back to. A panel that moved focus inside on open has
        // already taken it, so the last control OUTSIDE the dock is the invoker.
        invokers.set(panel, lastOutside);
      }
      for (const side of ["left", "right"] as const) {
        const onSide = now.filter((p) => dockSide(p) === side);
        if (onSide.length < 2) continue;
        // The comment column shown on its own (a comment arrived, Suggesting
        // began) yields to a panel the person opened; asked for, it takes the
        // slot like any other panel.
        const review = ed.reviewSidebar;
        const autoReview = review && onSide.includes(review) && ed.reviewSidebarPreference !== true;
        const contenders = autoReview ? onSide.filter((p) => p !== review) : onSide;
        const keep = survivorOf(contenders, opened, doc.activeElement);
        const focusBefore = doc.activeElement as HTMLElement | null;
        for (const other of onSide) if (other !== keep) close(other, { displaced: true });
        // The closed panel's own close handler may hand focus to ITS invoker;
        // the panel that just opened keeps the focus it took.
        if (keep!.contains(focusBefore) && !keep!.contains(doc.activeElement)) focusBefore!.focus({ preventScroll: true });
      }
      for (const panel of closed) {
        // Never leave focus on <body> (or inside a now-hidden panel).
        const active = doc.activeElement;
        if (!active || active === doc.body || panel.contains(active)) returnFocus(panel);
      }
      // The comment column comes back when the right panel that displaced it goes.
      if (displacedReview !== undefined && closed.some((p) => dockSide(p) === "right") && visible("right").length === 0) {
        const saved = displacedReview;
        displacedReview = undefined;
        if (ed.restoreReview) ed.restoreReview(saved);
        else ed.reviewSidebarPreference = saved?.preference ?? null;
        ed.reanchorPageOverlays?.();
      } else if (ed.reviewSidebar && opened.has(ed.reviewSidebar) && isShown(ed.reviewSidebar)) {
        // The column took the slot itself; nothing is waiting to come back.
        displacedReview = undefined;
      }
      for (const side of ["left", "right"] as const) setRootAttribute("html", `data-dock-${side}`, visible(side).length > 0 ? "" : null, scope);
      known = new Set(panels().filter(isShown));
      if (opened.size || closed.length) ed.reanchorPageOverlays?.();
    } finally {
      reconciling = false;
    }
  }
  const observer = new view.MutationObserver(reconcile);
  observer.observe(workarea, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden"] });

  // ---- Escape from anywhere inside a panel ----------------------------------
  // Bubble phase and only when nothing inside handled it: a menu, a combobox or
  // a composer inside the panel that answers Escape keeps that Escape. The
  // comment column runs its own two-step Escape (card, then column), which
  // `editor_review_margin.mjs` owns.
  doc.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) return;
      const target = event.target;
      if (!(target instanceof view.HTMLElement)) return;
      const panel = panels().find((p) => p !== ed.reviewSidebar && isShown(p) && p.contains(target));
      if (!panel) return;
      if (target.closest("[role='menu'], [role='listbox']")) return;
      event.preventDefault();
      close(panel);
      queueMicrotask(() => {
        const active = doc.activeElement;
        if (!active || active === doc.body || panel.contains(active) || active === closeButtonOf(panel)) returnFocus(panel);
        else if (!invokers.has(panel)) ed.focusEditorSurface?.();
      });
    },
    { signal },
  );

  // ---- Width ----------------------------------------------------------------
  const widths: Record<DockSide, number> = { left: loadWidth("left", view) ?? DOCK_WIDTH.default, right: loadWidth("right", view) ?? DOCK_WIDTH.default };
  const applyWidth = (side: DockSide) => {
    setRootStyle("html", `--dock-w-${side}`, `${widths[side]}rem`, scope);
    dockSlice.set(scope, (state) => ({ widths: { ...state.widths, [side]: widths[side] } }));
  };
  function setWidth(side: DockSide, rem: number, remember = true): void {
    widths[side] = clampDockWidth(rem);
    applyWidth(side);
    if (remember) saveWidth(side, widths[side], view);
    ed.reanchorPageOverlays?.();
  }
  applyWidth("left");
  applyWidth("right");

  const rtl = () => root.dir === "rtl";
  const remPx = () => parseFloat(view.getComputedStyle(root).fontSize) || 16;
  const hooks = dockHooks(scope);
  hooks.setWidth = setWidth;
  hooks.saveWidth = (side, width) => saveWidth(side, width, view);
  hooks.rtl = rtl;
  hooks.remPx = remPx;
  /** One splitter per side panel (the add-in panel brings its own). */
  const carriesHandle = (panel: HTMLElement) => panel !== ed.reviewSidebar && !panel.classList.contains("plugin-panel");
  function attachHandles(): void {
    const next = panels().filter(carriesHandle);
    const current = dockSlice.get(scope).handles;
    if (next.length === current.length && next.every((panel, at) => panel === current[at])) return;
    dockSlice.set(scope, { handles: next });
  }
  const handleObserver = new view.MutationObserver(() => attachHandles());
  handleObserver.observe(workarea, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  attachHandles();
  reconcile();

  return {
    panels,
    visible,
    close,
    width: (side) => widths[side],
    setWidth,
  };
}

/** Whether the caret was in a table at the last toolbar pass. */
const followLocal = defineLocal("dockFollow", () => ({ inTable: false }));

export interface FollowPropertiesTabEd {
  scope: DocsScope;
  paragraphPropertiesPanel: HTMLElement;
  tablePropertiesPanel: HTMLElement;
  toggleTableProperties: (open: boolean, options: { follow: boolean }) => void;
  toggleParagraphProperties: (open: boolean, focus: null, options: { follow: boolean }) => void;
}

/**
 * The Properties panel's tab follows the selection (docs/184 D5, audit
 * DIALOGS-07; ONLYOFFICE's RightMenu): the caret entering a table moves an open
 * panel to Table, leaving it moves it back to Paragraph — without taking the
 * caret out of the document. Only on that change, so a person who picks the
 * Paragraph tab inside a table keeps it. Called from the toolbar pass; O(1).
 */
export function followPropertiesTab(ed: FollowPropertiesTabEd, inTable: boolean, hasSelection: boolean): void {
  const follow = followLocal(ed.scope);
  if (inTable === follow.inTable) return;
  follow.inTable = inTable;
  if (inTable && !ed.paragraphPropertiesPanel.hidden) ed.toggleTableProperties(true, { follow: true });
  else if (!inTable && !ed.tablePropertiesPanel.hidden && hasSelection) ed.toggleParagraphProperties(true, null, { follow: true });
}
