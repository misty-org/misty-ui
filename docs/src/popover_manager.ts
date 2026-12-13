// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// THE ANCHORED-POPOVER MANAGER: one implementation of "a small menu hangs off
// a button until you point somewhere else".
//
// It was ninety lines in the middle of `main.js`, which meant every surface
// that wanted this behaviour had to be built in `main.js` too — and the ones
// built in modules got it by having the manager handed down to them a function
// at a time. That is the HF-085 seam problem in miniature: the rule was
// reachable only from the file that happened to hold it, and the footer's
// language picker is the surface that made that cost visible.
//
// What the manager guarantees, and what no call site should re-implement: one
// popover open at a time, anchored under its trigger and flipped above it when
// the viewport is short, dismissed on an outside `pointerdown` and on Escape,
// with focus returned to the trigger it came from. `registerPopover` takes a
// `reflect()` that syncs the menu's controls on every open, so a menu is never
// painted from stale state.
import { useCallback, type MouseEvent as ReactMouseEvent } from "react";
import { popoverAnchor, popoverPosition } from "./popover_position";
import { commit, currentScope, defineLocal, defineSlice, elementOf, useScope, type DocsScope, useSlice } from "./scope";
import { reflectControl, useControl } from "./control_state";

export interface Popover {
  readonly btn: HTMLElement;
  readonly menu: HTMLElement;
  readonly key: string | null;
  readonly scope: DocsScope;
  reflect: () => void;
  activeTrigger: HTMLElement | null;
  invoker: Element | null;
  needsDocument: boolean;
  close: () => void;
}

export interface PopoverHooks {
  documentReady?: () => boolean;
  focusFallback?: () => void;
}

export interface OpenPopoverOptions {
  keyboard?: boolean;
  anchor?: HTMLElement | null;
  anchorRect?: DOMRect | null;
}

export interface RegisterPopoverOptions {
  needsDocument?: boolean;
}

/** Which keyed popovers are open, by key: what a converted menu renders as its `hidden` (`usePopoverMenu`). A
 *  popover registered by element (`registerPopover`) writes its menu instead. */
export const popoverSlice = defineSlice("popovers", () => ({ open: {} as Readonly<Record<string, boolean>> }));

const popoverLocal = defineLocal("popovers", () => ({
  popovers: [] as Popover[],
  /** Whether there is anything for a document-scoped popover to act on. The
   *  toolbar menus act on the caret, so there is no honest thing for them to do
   *  without one; CHROME popovers opt out per-popover with `needsDocument:
   *  false`. Replaced once, at boot, by whoever owns the selection. */
  documentReady: (() => true) as () => boolean,
  /** Where focus goes when a popover closes holding it and neither its invoker nor
   *  its trigger can take it back: the document (installed at boot). */
  focusFallback: null as (() => void) | null,
  keyed: new Map<string, Popover>(),
}));

/** Installs the host's "is there something to act on" test and focus fallback. */
export function configurePopovers(hooks: PopoverHooks | null | undefined): void {
  const local = popoverLocal(currentScope());
  local.documentReady = hooks?.documentReady ?? local.documentReady;
  local.focusFallback = hooks?.focusFallback ?? local.focusFallback;
}

/** Whether `p`'s menu is on screen. */
export function popoverIsOpen(p: Popover): boolean {
  return p.key === null ? !p.menu.hidden : !!popoverSlice.get(p.scope).open[p.key];
}

function setPopoverOpen(p: Popover, open: boolean): void {
  if (p.key !== null) {
    const key = p.key;
    popoverSlice.set(p.scope, (state) => ({ open: { ...state.open, [key]: open } }));
  }
  p.menu.hidden = !open;
}

/** Whether `el` can take focus back: attached, enabled, rendered, not `<body>`. */
function canTakeFocus(el: Element | null, body: HTMLElement): boolean {
  return !!el && el.isConnected && el !== body && !(el as HTMLButtonElement).disabled && el.getClientRects().length > 0;
}

/** Re-syncs every popover that is currently on screen. The caret can move while
 *  one is open — arrow keys, a click through the menu's own gap — and a menu
 *  showing the previous paragraph's spacing is a menu that lies. */
export function reflectOpenPopovers(): void {
  for (const p of popoverLocal(currentScope()).popovers) if (popoverIsOpen(p)) p.reflect();
}

/** Closes all of them, for a surface that takes the screen over (a task pane
 *  opening beside the document). Through `closePopover`, so focus and
 *  `aria-expanded` are handled rather than left behind. */
export function closeAllPopovers(): void {
  for (const p of popoverLocal(currentScope()).popovers) closePopover(p);
}

/** Activates a chrome button WITHOUT letting the press take the document's
 *  selection: the `mousedown` default is what blurs the editing surface, and a
 *  toolbar that steals the caret cannot act on it. */
export function onButton(el: Element, handler: (event: MouseEvent) => void): void {
  el.addEventListener("mousedown", (e) => e.preventDefault());
  el.addEventListener("click", (e) => {
    e.preventDefault();
    handler(e as MouseEvent);
  });
}

/** `anchorRect` is the client rectangle to hang the menu from when neither the
 *  requested anchor nor the trigger is on screen (a chord that opens a
 *  toolbar's menu while that toolbar is hidden): placing it from a hidden
 *  element's empty rect put it in the window's top-left corner. */
export function openPopover(p: Popover, { keyboard = false, anchor = p.btn, anchorRect = null }: OpenPopoverOptions = {}): void {
  // An object can be selected with no text caret behind it (clicking a float
  // first thing), and its Fill/Outline pickers must still open. A CHROME
  // popover skips the gate entirely: the language picker is not about the
  // document, and going dead while the engine loads would make it a dead
  // control at exactly the moment someone needs out of a language they cannot
  // read.
  const local = popoverLocal(p.scope);
  if (p.needsDocument && !local.documentReady()) return;
  for (const q of local.popovers) if (q !== p) closePopover(q);
  // Measure the control the user actually activated, never a hidden popover owner.
  const visibleAnchor = popoverAnchor(anchor, p.btn);
  const r = !visibleAnchor.getClientRects().length && anchorRect ? anchorRect : visibleAnchor.getBoundingClientRect();
  // Who had focus when it opened: the trigger when opened from the keyboard,
  // the document when opened by pointer (the trigger's mousedown keeps focus
  // there) or from the palette (which hands focus back before it runs).
  const before = document.activeElement;
  p.invoker = before && before !== p.scope.body && !p.menu.contains(before) ? before : null;
  setPopoverOpen(p, true);
  p.activeTrigger = visibleAnchor;
  reflectControl(p.btn, { expanded: visibleAnchor === p.btn }, p.scope);
  reflectControl(visibleAnchor, { expanded: true }, p.scope);
  if (p.key === null) p.reflect();
  else commit(() => p.reflect());
  const at = popoverPosition(
    r,
    { width: p.menu.offsetWidth, height: p.menu.offsetHeight },
    { width: window.innerWidth, height: window.innerHeight },
  );
  p.menu.style.left = `${at.left}px`;
  p.menu.style.top = `${at.top}px`;
  // Opened from the keyboard, the popover takes focus (docs/104 HF-070: it used
  // to leave focus on the trigger, so reaching a swatch meant tabbing through
  // the rest of the ribbon first). Opened by pointer it deliberately does NOT,
  // because these menus preserve the document selection on mouse interaction —
  // that is what the mousedown preventDefault in registerPopover is for.
  if (keyboard) focusFirstIn(p.menu);
}

// A control that reports itself as the current choice. Focus belongs on it
// rather than on the first row: opening the spacing menu should land on the
// spacing this paragraph already has, the way a native menu opens on its checked
// item, so the arrow keys start from where the user is (docs/104 HF-070).
const CHECKED_SELECTOR = '[aria-checked="true"], [aria-pressed="true"], [aria-selected="true"]';

/** Focuses the checked control inside `container`, or the first visible, enabled
 *  one when nothing is checked. */
export function focusFirstIn(container: ParentNode): HTMLElement | null {
  const focusable = [
    ...container.querySelectorAll<HTMLElement>(
      "a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])",
    ),
  ].filter((element) => element.getClientRects().length > 0);
  const target = focusable.find((element) => element.matches(CHECKED_SELECTOR)) ?? focusable[0];
  target?.focus({ preventScroll: true });
  return target ?? null;
}

export function closePopover(p: Popover): void {
  // Closing must not strand the keyboard (audit DIALOGS-05): if focus is inside
  // the menu it goes back to where the person was when it opened — the trigger
  // for a keyboard open, the document for a pointer or palette open. When that
  // is gone, the trigger; when the trigger is not on screen either (a gallery
  // opened from the palette while its ribbon tab is not showing), the document,
  // never `<body>`.
  const holdsFocus = p.menu.contains(document.activeElement);
  const trigger = p.activeTrigger ?? p.btn;
  const invoker = p.invoker;
  const focusFallback = popoverLocal(p.scope).focusFallback;
  setPopoverOpen(p, false);
  reflectControl(p.btn, { expanded: false }, p.scope);
  if (trigger !== p.btn) reflectControl(trigger, { expanded: false }, p.scope);
  if (holdsFocus) {
    if (invoker instanceof HTMLElement && canTakeFocus(invoker, p.scope.body)) invoker.focus({ preventScroll: true });
    else if (canTakeFocus(trigger, p.scope.body)) trigger.focus({ preventScroll: true });
    else if (focusFallback) focusFallback();
    else trigger.focus({ preventScroll: true });
  }
  p.activeTrigger = null;
  p.invoker = null;
}

export function registerPopover(
  btn: HTMLElement,
  menu: HTMLElement,
  reflect: () => void,
  { needsDocument = true }: RegisterPopoverOptions = {},
): Popover {
  const scope = currentScope();
  const p: Popover = { btn, menu, key: null, scope, reflect, activeTrigger: null, invoker: null, needsDocument, close: () => {} };
  // A handle, so a menu that acts on a click can dismiss itself through the
  // manager rather than hiding the element behind its back and stranding
  // `aria-expanded` and the keyboard's place.
  p.close = () => closePopover(p);
  popoverLocal(scope).popovers.push(p);
  onButton(btn, (event) => togglePopover(p, event));
  // Keep clicks inside the menu from stealing the selection focus, but let form
  // controls (inputs, selects) focus, toggle, and open normally.
  menu.addEventListener("mousedown", (e) => keepSelection(e));
  return p;
}

function togglePopover(p: Popover, event: MouseEvent | null): void {
  if (popoverIsOpen(p)) closePopover(p);
  else openPopover(p, { keyboard: event?.detail === 0 });
}

function keepSelection(e: { target: EventTarget | null; preventDefault(): void }): void {
  if (!["INPUT", "SELECT", "OPTION"].includes((e.target as Element).tagName)) e.preventDefault();
}

/** Registers the popover a converted region renders under `key` (its trigger spreads `usePopoverTrigger(key)`,
 *  its menu `usePopoverMenu(key)`), and returns the same handle `registerPopover` does, for `openPopover`,
 *  `closePopover` and `p.close()`. Open state lives in `popoverSlice`; the menu renders it. */
export function definePopover(key: string, reflect: () => void, { needsDocument = true }: RegisterPopoverOptions = {}, scope: DocsScope = currentScope()): Popover {
  const local = popoverLocal(scope);
  if (local.keyed.has(key)) throw new Error(`popover ${key} is already registered`);
  const mounted = (part: "button" | "menu"): HTMLElement => {
    const element = elementOf(scope, `popover:${key}:${part}`);
    if (!element) throw new Error(`popover ${key} has no ${part} rendered`);
    return element;
  };
  const p: Popover = {
    get btn() { return mounted("button"); },
    get menu() { return mounted("menu"); },
    key,
    scope,
    reflect,
    activeTrigger: null,
    invoker: null,
    needsDocument,
    close: () => closePopover(p),
  };
  local.popovers.push(p);
  local.keyed.set(key, p);
  return p;
}

/** What a converted popover's trigger spreads: its ref, `aria-expanded` from the manager, and `onButton`'s
 *  selection-keeping press that opens and closes the popover. */
export function usePopoverTrigger<T extends HTMLElement = HTMLButtonElement>(key: string) {
  const scope = useScope();
  const { ref: controlRef, state } = useControl<T>(`popover:${key}:button`);
  const ref = useCallback(
    (element: T | null) => {
      controlRef(element);
      if (element) scope.elements.set(`popover:${key}:button`, element);
      else scope.elements.delete(`popover:${key}:button`);
    },
    [scope, key, controlRef],
  );
  const onMouseDown = useCallback((event: ReactMouseEvent<T>) => event.preventDefault(), []);
  const onClick = useCallback(
    (event: ReactMouseEvent<T>) => {
      event.preventDefault();
      const p = popoverLocal(scope).keyed.get(key);
      if (p) togglePopover(p, event.nativeEvent);
    },
    [scope, key],
  );
  return { ref, "aria-expanded": state.expanded ?? false, onMouseDown, onClick };
}

/** What a converted popover's menu spreads: its ref, `hidden` from `popoverSlice`, and the press that keeps the
 *  document's selection. The manager places it (`style.left` / `style.top`) after measuring it. */
export function usePopoverMenu<T extends HTMLElement = HTMLDivElement>(key: string) {
  const scope = useScope();
  const open = useSlice(popoverSlice, (state) => !!state.open[key]);
  const ref = useCallback(
    (element: T | null) => {
      if (element) scope.elements.set(`popover:${key}:menu`, element);
      else scope.elements.delete(`popover:${key}:menu`);
    },
    [scope, key],
  );
  const onMouseDown = useCallback((event: ReactMouseEvent<T>) => keepSelection(event), []);
  return { ref, hidden: !open, onMouseDown };
}

/** The keyed popover's handle, for a component that opens it itself (a palette row, a split button's half). */
export function usePopover(key: string) {
  const scope = useScope();
  const open = useSlice(popoverSlice, (state) => !!state.open[key]);
  return {
    open,
    show: (options?: OpenPopoverOptions) => {
      const p = popoverLocal(scope).keyed.get(key);
      if (p) openPopover(p, options);
    },
    hide: () => {
      const p = popoverLocal(scope).keyed.get(key);
      if (p) closePopover(p);
    },
  };
}

export function installPopoverManager(): void {
  const scope = currentScope();
  const { popovers } = popoverLocal(scope);
  // `pointerdown` — the phase every other dismissable surface uses (#556). The
  // last holdout on `mousedown`, which a pen or a consumed touch never produces.
  document.addEventListener(
    "pointerdown",
    (e) => {
      const target = e.target as Node | null;
      for (const p of popovers) {
        if (
          popoverIsOpen(p) &&
          !p.menu.contains(target) &&
          target !== p.btn &&
          !p.btn.contains(target) &&
          target !== p.activeTrigger &&
          !p.activeTrigger?.contains(target)
        ) {
          closePopover(p);
        }
      }
    },
    { signal: scope.signal },
  );
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") for (const p of popovers) if (popoverIsOpen(p)) closePopover(p);
    },
    { signal: scope.signal },
  );
}
