// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The editor's one modal contract (docs/104 theme T-04).
//
// Nine dialogs used to hand-roll their own dismissal, and they diverged: Split
// cell ignored Escape, backdrop clicks and Enter; the style-name prompt lost
// Escape as soon as you tabbed off its input; only six of the nine trapped Tab
// at all, so the rest let the keyboard walk out into the ribbon behind their own
// dimmed backdrop; `syncModalLock` knew about exactly two of them, so ⌘F opened
// Find *behind* whichever modal was on screen. Every one of those is the same
// defect — a rule that enumerates its subjects is one omission from being wrong.
//
// So the rule lives here instead, once, and every modal gets it by registering:
//
//   * opening moves focus INTO the dialog and remembers what had it;
//   * Escape, a backdrop click, and close/cancel are ONE path — they close and
//     put focus back where it came from;
//   * Tab cycles inside the dialog and cannot leave it, including recovering
//     focus that has already escaped;
//   * application shortcuts do not fire while a modal is open, but text-editing
//     chords still reach the dialog's own fields;
//   * the topmost modal owns the keyboard, and it is the ONLY one painted:
//     a modal opened from a modal stands in for it until it closes (D1a).
//
// The primitive ADOPTS existing markup rather than generating it. The dialogs
// are authored in editor.html with their real labels, `aria-labelledby` and
// `aria-describedby` wiring; regenerating that from JS would trade a solved
// accessibility problem for an unsolved one.

import { useCallback, type MouseEvent as ReactMouseEvent } from "react";
import { currentScope, defineLocal, defineSlice, elementOf, useElementRef, useScope, type DocsScope, useSlice } from "./scope";
import { setRootClass } from "./root_state";

export type ModalCloseReason = string;

export interface ModalOptions {
  initialFocus?: () => Element | null | undefined;
  fallbackFocus?: () => (Element & HTMLOrSVGElement) | null | undefined | void;
  defaultAction?: () => void;
  toggleChord?: (event: KeyboardEvent) => unknown;
  onOpen?: () => void;
  escape?: (event: KeyboardEvent) => unknown;
  onClose?: (reason: ModalCloseReason) => void;
}

export interface ModalController {
  readonly isOpen: boolean;
  open(): ModalController;
  close(reason?: ModalCloseReason): ModalController;
}

export interface ModalHooks {
  firstOpen?: (() => void) | null;
}

interface ModalEntry {
  readonly element: HTMLElement | null;
  readonly key: string | null;
  readonly scope: DocsScope;
  options: ModalOptions;
  returnFocus: HTMLElement | null;
  closing: boolean;
  controller: ModalController | null;
  backdropArmed: boolean;
  suspended: boolean;
}

type Focusable = Element & HTMLOrSVGElement;

/** Which keyed modals are on screen, by key: what a converted dialog renders as its overlay's `hidden`
 *  (`useModalOverlay`). A modal registered by element (`registerModal`) writes its element instead. */
export const modalSlice = defineSlice("modals", () => ({ shown: {} as Readonly<Record<string, boolean>> }));

const modalLocal = defineLocal("modal", () => ({
  /** Open modals, innermost last. The array is the single source of truth for
   *  "is a modal open" — nothing else may answer that question. */
  stack: [] as ModalEntry[],
  listenersInstalled: null as AbortSignal | null,
  onFirstOpen: null as (() => void) | null,
  keyed: new Map<string, ModalEntry>(),
}));

/** Chords that belong to the focused text field rather than to the
 *  application. Everything else with a modifier is refused while a modal is
 *  open: an application command that fires behind a blocking dialog is the
 *  HF-063 defect, and refusing an unknown chord is the safe direction — the
 *  user loses one keystroke, instead of losing sight of where their keystrokes
 *  are going. Undo/redo are included because a dialog's fields are editable. */
const TEXT_EDITING_CHORDS = new Set(["a", "c", "v", "x", "z", "y"]);

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not(:disabled)",
  "input:not(:disabled):not([type='hidden'])",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

/** Elements already registered, so a double registration is loud. */
const registered = new WeakSet<HTMLElement>();

/** Hook run when the stack goes empty → non-empty. The editor uses it to put
 *  away chrome that must never paint over a modal (docs/104 HF-089: a pinned
 *  tracked-change card floated above the scrim with live Accept/Reject
 *  buttons). One hook beats teaching every open path about every popover. */
export function setModalHooks({ firstOpen }: ModalHooks = {}) {
  modalLocal(currentScope()).onFirstOpen = typeof firstOpen === "function" ? firstOpen : null;
}

/** True while any registered modal is open. The predicate every global
 *  shortcut and outside-click handler should consult. */
export function modalIsOpen(scope: DocsScope = currentScope()): boolean {
  return modalLocal(scope).stack.length > 0;
}

/** The modal that currently owns the keyboard, or null. */
function top(scope: DocsScope): ModalEntry | null {
  const stack = modalLocal(scope).stack;
  return stack.length ? stack[stack.length - 1] : null;
}

function overlayOf(entry: ModalEntry): HTMLElement | null {
  return entry.key === null ? entry.element : elementOf(entry.scope, `modal:${entry.key}`);
}

function isShown(entry: ModalEntry): boolean {
  if (entry.key === null) return !entry.element?.hidden;
  return !!modalSlice.get(entry.scope).shown[entry.key];
}

function setShown(entry: ModalEntry, on: boolean): void {
  if (entry.key !== null) {
    const key = entry.key;
    modalSlice.set(entry.scope, (state) => ({ shown: { ...state.shown, [key]: on } }));
  }
  const element = overlayOf(entry);
  if (element) element.hidden = !on;
}

/** Visible, enabled, focusable descendants in DOM order. `getClientRects` is
 *  the cheap "is it actually on screen" test — contextual ribbon panels hide
 *  whole groups, and focusing something invisible is how the editor used to
 *  appear frozen after Split cell closed (HF-062). */
function focusable(element: HTMLElement): Focusable[] {
  return [...element.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
    (node) => node.getClientRects().length > 0,
  );
}

function focusFirst(entry: ModalEntry): Focusable | null {
  const overlay = overlayOf(entry);
  const explicit = entry.options.initialFocus?.() as Focusable | null | undefined;
  const target: Focusable | undefined = explicit && explicit.getClientRects().length > 0 ? explicit : overlay ? focusable(overlay)[0] : undefined;
  target?.focus({ preventScroll: true });
  return target ?? null;
}

/** Tab containment. Unlike the helper this replaces, it also recovers focus
 *  that is already outside — a trap that only fires at the first and last
 *  element has nothing to say once focus has left, which is exactly when it
 *  matters. */
function trapTab(event: KeyboardEvent, entry: ModalEntry) {
  const overlay = overlayOf(entry);
  const items = overlay ? focusable(overlay) : [];
  if (items.length === 0) {
    // Nothing to focus inside, but the dialog is still modal: keep the keyboard
    // from wandering into the inert chrome behind it.
    event.preventDefault();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (!overlay?.contains(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus({ preventScroll: true });
    return;
  }
  if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus({ preventScroll: true });
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus({ preventScroll: true });
  }
}

function installListeners(scope: DocsScope) {
  const local = modalLocal(scope);
  const signal = scope.signal;
  if (local.listenersInstalled === signal) return;
  local.listenersInstalled = signal;

  // Capture phase, on the document, so this runs before any handler the editor
  // registered — including the ones that used to open Find or the palette from
  // inside a modal. Capture also means ordering does not depend on which module
  // happened to load first.
  document.addEventListener(
    "keydown",
    (event: KeyboardEvent) => {
      const entry = top(scope);
      if (!entry) return;

      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        // A dialog may spend Escape on something smaller first — a data grid
        // abandons the entry being typed, as a spreadsheet does — and only an
        // Escape it does not spend closes it.
        if (entry.options.escape?.(event)) return;
        entry.controller?.close("escape");
        return;
      }

      if (event.key === "Tab") {
        trapTab(event, entry);
        return;
      }

      if (event.key === "Enter" && entry.options.defaultAction) {
        // Only for dialogs with no <form> of their own: a form already turns
        // Enter into submit, and firing both would apply twice. Enter on a
        // control that has its own meaning (a button, a multi-line field, a
        // native select) belongs to that control.
        const target = event.target;
        const tag = target instanceof Element ? target.tagName : "";
        if (!["BUTTON", "TEXTAREA", "SELECT", "A"].includes(tag) && !event.isComposing) {
          event.preventDefault();
          entry.options.defaultAction();
        }
        return;
      }

      // A surface opened by a chord stays toggleable by that chord — otherwise
      // the lock below swallows the second press and strands it open.
      if (entry.options.toggleChord?.(event)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        entry.controller?.close("toggle");
        return;
      }

      // Application shortcuts are inert while a modal is open. Text-editing
      // chords still reach the dialog's fields; everything else is swallowed
      // AND default-prevented, because merely stopping propagation would hand
      // ⌘S / ⌘P / ⌘F straight to the browser instead of to the editor.
      const modifier = event.metaKey || event.ctrlKey;
      if (modifier && !event.altKey) {
        const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
        if (!TEXT_EDITING_CHORDS.has(key)) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
        }
      }
    },
    { capture: true, signal },
  );

  // Last line of the trap: anything that moves focus out of the topmost modal
  // without going through Tab (a programmatic `.focus()`, a repaint that
  // detaches the focused node) is pulled back. Without this the dialog can
  // still be left claiming `aria-modal` while the keyboard is somewhere else.
  document.addEventListener("focusin", (event) => {
    const entry = top(scope);
    if (!entry || entry.closing) return;
    if (overlayOf(entry)?.contains(event.target as Node | null)) return;
    focusFirst(entry);
  }, { signal });
}

/** Registers `element` (an existing `.dialog-overlay`-style node) as a modal and
 *  returns its controller. One registration per element; a second throws rather
 *  than quietly double-binding its listeners.
 *
 *  Options:
 *    initialFocus()  — the control to focus on open; defaults to the first
 *                      focusable descendant.
 *    fallbackFocus() — where focus goes when the opener has gone away (the
 *                      object context bar is rebuilt on every repaint, so its
 *                      buttons detach while a dialog is open).
 *    defaultAction() — what Enter does, for dialogs with no <form>.
 *    toggleChord(e)  — the chord that opened this surface, so pressing it again
 *                      closes it instead of being swallowed by the lock.
 *    onOpen()        — run after the element is shown and focused.
 *    escape(event)   — return true to spend an Escape on something smaller
 *                      than the dialog (a grid abandoning the entry being
 *                      typed); only an Escape it does not spend closes it.
 *    onClose(reason) — run after the element is hidden, before focus is
 *                      restored. Reasons: "escape", "backdrop", or whatever the
 *                      caller passes to close().
 */
export function registerModal(element: HTMLElement, options: ModalOptions = {}): ModalController {
  const scope = currentScope();
  installListeners(scope);
  if (registered.has(element)) {
    throw new Error(`modal #${element.id || "(anonymous)"} is already registered`);
  }
  registered.add(element);

  const entry: ModalEntry = {
    element,
    key: null,
    scope,
    options,
    returnFocus: null,
    closing: false,
    controller: null,
    backdropArmed: false,
    /** Hidden because another modal opened over it (`docs/184` D1a). */
    suspended: false,
  };

  // Backdrop dismissal requires press AND release on the backdrop. Closing on
  // mousedown alone throws the dialog away when a drag that started inside a
  // text field happens to end on the scrim — a real way to lose typed input.
  element.addEventListener("mousedown", (event) => pressOverlay(entry, event.target, element));
  element.addEventListener("click", (event) => clickOverlay(entry, event.target, element));

  return controllerFor(entry);
}

/** Registers the modal a converted dialog renders under `key` (its overlay spreads `useModalOverlay(key)`), and
 *  returns the same controller `registerModal` does. Open state lives in `modalSlice`; the overlay renders it. Call
 *  it from the module that owns the dialog, at boot, with the options `registerModal` takes. */
export function defineModal(key: string, options: ModalOptions = {}, scope: DocsScope = currentScope()): ModalController {
  installListeners(scope);
  const local = modalLocal(scope);
  if (local.keyed.has(key)) throw new Error(`modal ${key} is already registered`);
  const entry: ModalEntry = {
    element: null,
    key,
    scope,
    options,
    returnFocus: null,
    closing: false,
    controller: null,
    backdropArmed: false,
    suspended: false,
  };
  local.keyed.set(key, entry);
  return controllerFor(entry);
}

function pressOverlay(entry: ModalEntry, target: EventTarget | null, overlay: HTMLElement): void {
  entry.backdropArmed = target === overlay;
}

function clickOverlay(entry: ModalEntry, target: EventTarget | null, overlay: HTMLElement): void {
  const armed = entry.backdropArmed;
  entry.backdropArmed = false;
  if (armed && target === overlay) entry.controller?.close("backdrop");
  // Every dialog's ✕ closes it, through the same path as Escape. Dialogs used
  // to wire their own ✕, and one that forgot (AI provider) shipped a dead close
  // button. close() is idempotent, so a dialog's own handler running first is
  // harmless.
  const button = target instanceof Element ? target.closest<HTMLButtonElement>(".dialog-close") : null;
  if (button && overlay.contains(button) && !button.disabled) entry.controller?.close("button");
}

/** What a converted dialog's overlay spreads: its ref, its `hidden` from `modalSlice`, and the backdrop and ✕
 *  handling `registerModal` adds by listener. `<div id="wordCountDialog" className="dialog-overlay" {...overlay}>`. */
export function useModalOverlay(key: string) {
  const scope = useScope();
  const shown = useSlice(modalSlice, (state) => !!state.shown[key]);
  const ref = useElementRef<HTMLDivElement>(`modal:${key}`);
  const onMouseDown = useCallback((event: ReactMouseEvent<HTMLDivElement>) => {
    const entry = modalLocal(scope).keyed.get(key);
    if (entry) pressOverlay(entry, event.target, event.currentTarget);
  }, [scope, key]);
  const onClick = useCallback((event: ReactMouseEvent<HTMLDivElement>) => {
    const entry = modalLocal(scope).keyed.get(key);
    if (entry) clickOverlay(entry, event.target, event.currentTarget);
  }, [scope, key]);
  return { ref, hidden: !shown, onMouseDown, onClick };
}

/** A converted dialog's own handle on its modal: whether it is open, and `open()` / `close(reason)` through the
 *  controller its module registered with `defineModal(key, …)`. */
export function useModal(key: string) {
  const scope = useScope();
  const isOpen = useSlice(modalSlice, (state) => !!state.shown[key]);
  const open = useCallback(() => void modalLocal(scope).keyed.get(key)?.controller?.open(), [scope, key]);
  const close = useCallback((reason?: ModalCloseReason) => void modalLocal(scope).keyed.get(key)?.controller?.close(reason), [scope, key]);
  return { isOpen, open, close };
}

function controllerFor(entry: ModalEntry): ModalController {
  const { options, scope } = entry;
  const stack = modalLocal(scope).stack;
  const controller: ModalController = {
    get isOpen() {
      return stack.includes(entry);
    },

    /** Shows the dialog, remembers the opener, and moves focus in. */
    open(): ModalController {
      if (controller.isOpen) return controller;
      const wasEmpty = stack.length === 0;
      entry.returnFocus =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      entry.closing = false;
      // NEVER A MODAL OVER A MODAL (`docs/184` D1a, the owner, 2026-11-01:
      // "popup over a popup — who designed it"). The dialog underneath steps
      // aside instead of staying painted under a second scrim: it is hidden but
      // keeps its place on the stack and all of its state (no `onClose`, so a
      // half-filled form is not reset), and it comes back, with focus on the
      // control that opened the second one, when the second one closes. At most
      // one `.dialog-overlay` is ever visible; `dialog-stacking.spec.mjs` holds it.
      const below = top(scope);
      if (below && isShown(below)) {
        setShown(below, false);
        below.suspended = true;
      }
      setShown(entry, true);
      stack.push(entry);
      setRootClass("body", "modal-open", true, scope);
      if (wasEmpty) modalLocal(scope).onFirstOpen?.();
      // Deferred one microtask: the dialog's own open path often fills fields
      // immediately after calling this, and focusing a control it is about to
      // rewrite loses the caret position.
      queueMicrotask(() => {
        if (!controller.isOpen) return;
        focusFirst(entry);
        options.onOpen?.();
      });
      return controller;
    },

    /** Hides the dialog and returns focus to whatever opened it. */
    close(reason: ModalCloseReason = "close"): ModalController {
      const index = stack.indexOf(entry);
      if (index === -1) return controller;
      entry.closing = true;
      const wasTop = index === stack.length - 1;
      stack.splice(index, 1);
      setShown(entry, false);
      entry.suspended = false;
      // The dialog this one stood in for comes back BEFORE focus is restored:
      // the opener lives inside it, and a hidden opener has no client rects.
      const resumed = wasTop ? top(scope) : null;
      if (resumed?.suspended) {
        setShown(resumed, true);
        resumed.suspended = false;
      }
      if (stack.length === 0) setRootClass("body", "modal-open", false, scope);
      options.onClose?.(reason);
      const opener = entry.returnFocus;
      entry.returnFocus = null;
      // The opener can have been removed or hidden while the dialog was up, in
      // which case focusing it silently drops the keyboard onto <body> and the
      // editor looks frozen. Fall back deliberately rather than hope.
      if (opener && opener.isConnected && opener.getClientRects().length > 0) {
        opener.focus({ preventScroll: true });
      } else {
        options.fallbackFocus?.()?.focus({ preventScroll: true });
      }
      entry.closing = false;
      return controller;
    },
  };

  entry.controller = controller;
  return controller;
}
