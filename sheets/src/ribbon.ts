// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The Excel shell: title-bar additions, tab strip, ribbon and File page —
// UX-SHELL-06/07/08, built to the owner-approved prototype
// (`docs/prototypes/excel-shell-2026/`, docs/95).
//
// **This chrome owns its controls.** The previous ribbon borrowed the live
// toolbar's DOM nodes and moved them into its own tree, then mirrored their
// state back through a MutationObserver; a control could therefore look only
// one way and live in only one place, and a command that lived only in the
// right-click menu did not exist for it at all (23 of 197). Now every button
// here is drawn from `ribbon.model.js` and runs through the command registry
// (`commands.js`). Nothing in the editor changes parent.
//
// What it still uses from the toolbar is behaviour, never position: a control
// whose popup the toolbar already builds (borders, colours, merge, orientation)
// is clicked, and the popup it opens is re-anchored under the ribbon button.

import { command, run, all as allCommands } from "./commands";
import {
  TABS,
  FILE_RAIL,
  OPTIONS_COMMANDS,
  DESCRIPTIONS,
  QAT_KEYTIPS,
  TOP_KEYTIPS,
  menuIds,
  type RibbonButtonOptions,
  type RibbonCheck,
  type RibbonCombo,
  type RibbonGroup,
  type RibbonItem,
  type RibbonMenuEntry,
  type RibbonRows,
  type RibbonSubmenu,
  type RibbonTab,
} from "./ribbon.model";
import { bodyEl, editorSignal, hasSheetsRoot, htmlEl } from "./dom_root";
import { elementOf, maybeCurrentScope } from "./scope";
import { setRootClass } from "./root_state";

export type RibbonRoot = Document | ShadowRoot | HTMLElement;

export interface RibbonEditorApi {
  currentTheme?(): string;
  on?(event: string, listener: () => void): (() => void) | void;
}

export interface RibbonElement extends HTMLDivElement {
  _syncs?: number;
  _select?: (id: string) => void;
  _toggleDisplay?: () => void;
}

export interface RibbonStartOptions {
  root?: RibbonRoot;
  host?: HTMLElement;
  editor?: RibbonEditorApi;
}

interface SubMenuButton extends HTMLButtonElement {
  _sub?: HTMLDivElement | null;
}

interface MobileBarElement extends HTMLDivElement {
  _paint?: () => void;
  _toggle?: (open: boolean) => void;
}

interface RibbonButtonSpec extends RibbonButtonOptions {
  id: string;
  icon: string;
  label: string;
}

interface OpenPopover {
  el: HTMLDivElement;
  owner: HTMLElement;
  onClose?: () => void;
}

interface KeyTipState {
  level: "top" | "tab" | "pop";
  typed: string;
}

interface MenuItemOptions {
  shortcut?: string;
  disabled?: boolean;
  checked?: boolean;
  title?: string;
  onRun: () => void;
}

interface SegmentedOption {
  label: string;
  proxy?: string;
  pick: () => void;
  on: () => boolean;
}

interface ShellInstance {
  host: HTMLElement;
  start(): Promise<RibbonElement | null>;
  stop(): void;
}

const LAYOUT_KEY = "oc.ribbon.layout";
// Excel's Ribbon Display Options (XL-UX-093): "always" shows the band, "tabs"
// shows only the tabs and floats the band over the grid when one is clicked.
const DISPLAY_KEY = "oc.ribbon.display";
const LABELS_KEY = "oc.ribbon.labels";
// Group names on, button labels off (owner, 2026-10-14; XL-UX-006/007/010):
// Excel's captions and dialog launchers, without a word under every icon.
const LABELS_DEFAULT = "captions";

/// One shell (UX-SHELL-08). The toolbar and Sheets chromes are retired; these
/// stay exported because the page bootstrap and the embed API call them.
export function chosenChrome(): string { return "ribbon"; }
export function setChrome(_mode?: string): void { /* one shell: nothing to choose */ }
export function ribbonRequested(): boolean { return true; }

const store = {
  get(k: string, d: string): string { try { return localStorage.getItem(k) || d; } catch { return d; } },
  set(k: string, v: string): void { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};

/* ── Icons ──────────────────────────────────────────────────────────────── */

let spriteText: Promise<string> | null = null;
/// The sprite's markup, fetched once per page whatever the number of editors.
function spriteSource(): Promise<string> {
  if (spriteText) return spriteText;
  // Carries this module's own stamp, so a deploy that changes the sprite is a
  // new URL rather than one a browser may still hold — including a cached 404.
  const sprite = new URL("../icons.fluent.svg", import.meta.url);
  const stamp = new URL(import.meta.url).searchParams.get("v");
  if (stamp) sprite.searchParams.set("v", stamp);
  spriteText = fetch(sprite)
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`sprite ${r.status}`))))
    .catch((e) => { console.warn("[shell] icon sprite failed to load", e); spriteText = null; return ""; });
  return spriteText;
}

function isPageRoot(root: RibbonRoot): boolean {
  return root === document || (hasSheetsRoot() && root === htmlEl());
}

function findById(root: RibbonRoot, id: string): HTMLElement | null {
  if ("getElementById" in root) return root.getElementById(id);
  return root.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
}

/// Put the sprite into `root`, once. `<use href="#fi-…">` resolves only
/// within its own tree, so a shadow root needs its own copy: the page's is
/// invisible from inside it, and every icon there drew as nothing.
async function ensureSprite(root: RibbonRoot): Promise<void> {
  if (findById(root, "oc-fluent-icons")) return;
  const svg = await spriteSource();
  if (!svg || findById(root, "oc-fluent-icons")) return;
  const holder = document.createElement("div");
  // The generated Fluent sprite, fetched from this origin, `<symbol>`s and
  // nothing else; `<use href>` only resolves against parsed symbols.
  // oc-safe-html: static local sprite, no interpolation.
  holder.innerHTML = svg;
  const sprite = holder.querySelector("svg");
  const parent: ParentNode = isPageRoot(root) ? bodyEl() : root;
  if (sprite) parent.insertBefore(sprite, parent.firstChild);
}

const SVG = "http://www.w3.org/2000/svg";
function icon(name: string, size: number): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "rb-ico");
  const use = document.createElementNS(SVG, "use");
  use.setAttribute("href", `#fi-${name}`);
  svg.appendChild(use);
  return svg;
}
const caret = (): SVGSVGElement => { const c = icon("chevron_down", 10); c.classList.add("rb-caret"); return c; };

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string | null,
  text?: string | null,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/// "Bold (Ctrl+B)" → "Bold". The model carries Excel's tooltip; the visible
/// label, when labels are on, is the part before the shortcut.
const shortLabel = (s: string): string => s.replace(/\s*\(.*\)\s*$/, "");

function isDisabled(n: HTMLElement): boolean {
  return "disabled" in n && Boolean((n as HTMLButtonElement).disabled);
}

/* ── One shell per editor ───────────────────────────────────────────────
 *
 * The shell is an *instance*, not module state, because an editor is not
 * always the page. `<opencalc-sheet>` mounts the same editor inside a shadow
 * root, and there the page's `document` is the wrong place for every one of
 * the shell's reaches: a `querySelector` does not see into the shadow tree, a
 * class on `<html>` does not style it, a popover appended to `document.body`
 * is outside its stylesheets, and `<use href="#fi-…">` resolves only within
 * its own tree. So each shell is built against two things:
 *
 *  - `root`: the `Document` or the element's `ShadowRoot` — every query, the
 *    icon sprite and the active element go through it;
 *  - `host`: the element carrying the chrome classes (`oc-chrome-ribbon`,
 *    `oc-phone`, `oc-backstage-open`) — `<html>` on the page, the embed's
 *    `.editor-body` shell in a shadow root — and, embedded, the layer that
 *    popovers and the File page are appended to.
 *
 * The page passes `document` and `<html>`, which is exactly what this module
 * reached for before it took parameters, so the page's shell is unchanged.
 *
 * An instance object rather than importing this module once per editor (the
 * `?i=` trick `embed.js` uses for `editor.js`): the registry this shell runs
 * commands through holds closures over the editor's own module scope, so it
 * is instanced *with the editor*, never separately from it — a second copy of
 * `commands.js` would be a registry with no commands in it. And the shells on
 * one page have to know about each other to decide which of them a keystroke
 * belongs to (`owns`), which one module can and several could not. */

const shells = new Map<RibbonRoot, ShellInstance>();   // root -> shell
let screenTipSeq = 0;       // a ScreenTip id per shell, unique on the page

/// The host of the embedded shell the pointer last went down in, or `null` for
/// anywhere else. A keystroke whose target is `<body>` came from nowhere in
/// particular — a click on something unfocusable inside an embed (a popover's
/// padding, the ribbon's background) leaves focus there — so it belongs to
/// whichever editor was last touched rather than to every one, or to none.
let lastPointer: HTMLElement | null = null;
let pointerWatched = false;
function watchPointer(): void {
  if (pointerWatched) return;
  pointerWatched = true;
  const signal = hasSheetsRoot() ? editorSignal() : undefined;
  signal?.addEventListener("abort", () => { pointerWatched = false; lastPointer = null; }, { once: true });
  document.addEventListener("pointerdown", (e) => {
    const path = e.composedPath();
    lastPointer = null;
    const rootHtml = hasSheetsRoot() ? htmlEl() : null;
    for (const s of shells.values()) if (s.host !== rootHtml && path.includes(s.host)) lastPointer = s.host;
  }, { capture: true, signal });
}
const fromNowhere = (e: Event): boolean => {
  const t = e.composedPath?.()[0] || e.target;
  const rootBody = hasSheetsRoot() ? bodyEl() : null;
  const rootHtml = hasSheetsRoot() ? htmlEl() : null;
  return !t || t === document || t === rootBody || t === rootHtml;
};

function createShell({ root, host, editor }: { root: RibbonRoot; host: HTMLElement; editor?: RibbonEditorApi }): ShellInstance {
  const page = isPageRoot(root);
  // Where popovers and the File page live. Inside the shadow tree when
  // embedded, or they would be outside its stylesheets.
  const layer = (): HTMLElement => (page ? bodyEl() : host);
  const $ = <T extends HTMLElement = HTMLElement>(sel: string): T | null => root.querySelector<T>(sel);
  const $$ = <T extends HTMLElement = HTMLElement>(sel: string): NodeListOf<T> => root.querySelectorAll<T>(sel);
  const findEl = (id: string): HTMLElement | null => {
    const scope = maybeCurrentScope();
    return scope && root === scope.html ? elementOf(scope, id) : findById(root, id);
  };
  const setHostClass = (name: string, on: boolean): void => {
    const scope = maybeCurrentScope();
    if (scope && host === scope.html) setRootClass("html", name, on, scope);
    else host.classList.toggle(name, on);
  };
  const activeEl = (): Element | null => ("activeElement" in root ? root.activeElement : null) || document.activeElement;
  const ed = (): RibbonEditorApi | undefined => editor || (window as Window & { opencalcEditor?: RibbonEditorApi }).opencalcEditor;
  /// The node an event really started on. A listener on `document` sees an
  /// event from inside a shadow root retargeted to the host element, so
  /// `e.target` cannot say whether a click landed inside a popover.
  const origin = (e: Event): Node | null => {
    const t = e.composedPath?.()[0] || e.target;
    return t instanceof Node ? t : null;
  };
  const closest = (n: Node | null, sel: string): HTMLElement | null =>
    n instanceof Element ? n.closest<HTMLElement>(sel) : null;
  /// Whether a keystroke or click is this editor's to answer. Embedded: only
  /// when it came from inside this editor — two editors on one page must not
  /// both raise KeyTips on one Alt, and a host page's own Escape is not ours.
  /// The page's shell answers everything except what came from inside an
  /// embedded editor, which has its own. A keystroke from nowhere (`<body>`)
  /// goes to the editor last touched (`lastPointer`).
  const owns = (e: Event): boolean => {
    const path = e.composedPath?.() || [];
    if (!page) return path.includes(host) || (fromNowhere(e) && lastPointer === host);
    for (const s of shells.values()) if (s.host !== host && path.includes(s.host)) return false;
    return !(fromNowhere(e) && lastPointer);
  };
  /* ── Popovers ───────────────────────────────────────────────────────────── */

  let openPop: OpenPopover | null = null;
  function closePop(): void {
    if (!openPop) return;
    const { el, owner, onClose } = openPop;
    openPop = null;
    el.remove();
    owner?.setAttribute("aria-expanded", "false");
    onClose?.();
  }

  /// Below `anchor` if it fits, above if not, clamped to the window — the same
  /// rule the editor's own `anchorMenu` follows.
  function place(el: HTMLElement, anchor: HTMLElement): void {
    const r = anchor.getBoundingClientRect();
    el.style.left = "0px";
    el.style.top = "0px";
    const w = el.offsetWidth, ht = el.offsetHeight;
    let left = r.left;
    if (left + w > window.innerWidth - 4) left = Math.max(4, window.innerWidth - 4 - w);
    let top = r.bottom + 2;
    if (top + ht > window.innerHeight - 4) top = r.top - 2 - ht >= 4 ? r.top - 2 - ht : Math.max(4, window.innerHeight - 4 - ht);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }

  function popover(owner: HTMLElement, build: (el: HTMLDivElement) => void, onClose?: () => void): HTMLDivElement {
    closePop();
    hideScreenTip();
    const el = h("div", "popmenu rb-pop");
    el.setAttribute("role", "menu");
    screenTipZone(el);   // a folded group's controls keep their tips in here
    build(el);
    layer().appendChild(el);
    place(el, owner);
    owner.setAttribute("aria-expanded", "true");
    openPop = { el, owner, onClose };
    el.querySelector<HTMLElement>("button, input")?.focus({ preventScroll: true });
    return el;
  }

  /// A dropdown listing commands by id, each run through the registry. Absent
  /// ids are skipped; a disabled one is shown disabled in place.
  ///
  /// An entry is one of (`ribbon.model.js` documents the shapes):
  ///  - a command id;
  ///  - `"-"`, a separator — dropped where it would lead, trail or double up,
  ///    because the items around it may be absent;
  ///  - `{ label, menu }`, a cascading submenu, as Excel's Highlight Cells
  ///    Rules › or More Functions › (XL-UX-037/041);
  ///  - `{ of: id }`, the entries a registered command lists (`entries()`),
  ///    for a menu whose contents are data — the functions of a category.
  function commandMenu(owner: HTMLElement, items: RibbonMenuEntry[]): void {
    const el = popover(owner, (list) => { fillMenu(list, items, () => { if (openPop?.el === el) place(el, owner); }); });
  }

  /// Whether a menu entry would draw anything: an empty submenu is worse than
  /// none, as an empty dropdown is (`applyCommandRules()`).
  function present(it: RibbonMenuEntry): boolean {
    if (it === "-") return false;
    if (typeof it === "string") { const c = command(it); return !!c && !(c.hidden && c.hidden()); }
    if ("of" in it) { const c = command(it.of); return !!c && !(c.hidden && c.hidden()); }
    if ("menu" in it) return it.menu.some(present);
    return false;
  }

  /// The row a menu draws for one runnable thing.
  function menuItem(label: string, { shortcut, disabled, checked, title, onRun }: MenuItemOptions): HTMLButtonElement {
    const b = h("button", "rb-pop-item", label);
    b.type = "button";
    b.setAttribute("role", "menuitem");
    if (title) b.title = title;
    if (shortcut) b.appendChild(h("span", "rb-pop-key", shortcut));
    if (disabled) b.disabled = true;
    if (checked) b.setAttribute("aria-checked", "true");
    b.addEventListener("click", (e) => { e.stopPropagation(); closePop(); onRun(); refocusGrid(); });
    return b;
  }

  /// Draw `items` into `list`. A submenu is appended *inside* the list that
  /// opened it (it is `position: fixed`, so where it sits in the tree does not
  /// move it): one click outside, one Escape or one `closePop` then takes the
  /// whole cascade down with the popover, and the outside-click test
  /// (`contains`) counts a click in a submenu as inside.
  ///
  /// `refit` re-places the list once a `{ of }` list has arrived: it was
  /// placed while still empty, so a list of 80 functions opened low on a
  /// phone ran 400px off the bottom of the screen.
  function fillMenu(list: HTMLDivElement, items: RibbonMenuEntry[], refit: () => void = () => {}): void {
    closeSiblingSubs(list);
    let pendingSep = false;
    const sep = () => { if (pendingSep && list.lastElementChild) list.appendChild(h("div", "rb-pop-sep")); pendingSep = false; };
    for (const it of items) {
      if (it === "-") { pendingSep = true; continue; }
      if (!present(it)) continue;
      sep();
      if (typeof it === "string") {
        const c = command(it);
        if (!c) continue;
        const b = menuItem(c.label || it, {
          shortcut: c.shortcut,
          disabled: c.enabled && !c.enabled(),
          checked: c.checked && c.checked(),
          onRun: () => run(it),
        });
        b.dataset.cmd = it;
        list.appendChild(b);
      } else if ("of" in it) {
        const c = command(it.of);
        if (!c) continue;
        const host = h("div", "rb-pop-entries");
        host.style.display = "contents";
        list.appendChild(host);
        // `entries()` may be a promise: a function category reads the
        // catalogue, which is loaded on first use.
        Promise.resolve(c.entries ? c.entries() : []).then((entries) => {
          for (const e of entries || []) {
            if (e === "-") { host.appendChild(h("div", "rb-pop-sep")); continue; }
            const b = menuItem(e.label, { title: e.title, onRun: e.run });
            b.dataset.entry = e.label;
            host.appendChild(b);
          }
          if (!host.childElementCount) host.appendChild(h("div", "rb-pop-empty", "None"));
          if (list.isConnected) refit();
        });
      } else {
        list.appendChild(subMenuItem(list, it));
      }
    }
  }

  /// A row that opens a cascading submenu to its side: on hover, as in Excel's
  /// menus, and on click or →, for a touch screen and the keyboard.
  function subMenuItem(list: HTMLDivElement, spec: RibbonSubmenu): SubMenuButton {
    const b: SubMenuButton = h("button", "rb-pop-item rb-pop-subitem", spec.label);
    b.type = "button";
    b.setAttribute("role", "menuitem");
    b.setAttribute("aria-haspopup", "true");
    b.setAttribute("aria-expanded", "false");
    b.dataset.sub = spec.label;
    b.appendChild(icon("chevron_right", 10));
    const open = () => {
      if (b._sub?.isConnected) return;
      // One submenu open per level: a sibling's goes, with its own children.
      for (const s of list.querySelectorAll<SubMenuButton>(":scope > .rb-pop-subitem")) {
        if (s !== b && s._sub) { s._sub.remove(); s._sub = null; s.setAttribute("aria-expanded", "false"); }
      }
      const sub = h("div", "popmenu rb-pop rb-pop-sub");
      sub.setAttribute("role", "menu");
      sub.setAttribute("aria-label", spec.label);
      // Beside the row, flipped to the left when there is no room on the
      // right, and clamped to the window like the editor's own submenus.
      const position = () => {
        const r = b.getBoundingClientRect();
        sub.style.left = "0px"; sub.style.top = "0px";
        const w = sub.offsetWidth, ht = sub.offsetHeight;
        let left = r.right + 2;
        if (left + w > window.innerWidth - 4) left = Math.max(4, r.left - 2 - w);
        let topPx = r.top - 4;
        if (topPx + ht > window.innerHeight - 4) topPx = Math.max(4, window.innerHeight - 4 - ht);
        sub.style.left = `${left}px`;
        sub.style.top = `${topPx}px`;
      };
      fillMenu(sub, spec.menu, position);
      list.appendChild(sub);
      b._sub = sub;
      b.setAttribute("aria-expanded", "true");
      position();
    };
    b.addEventListener("mouseenter", open);
    b.addEventListener("click", (e) => { e.stopPropagation(); open(); b._sub?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true }); });
    b.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); e.stopPropagation(); open(); b._sub?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true }); }
    });
    return b;
  }

  /// Hovering another row of a list closes the submenu a sibling opened. A row
  /// belongs to the nearest `.rb-pop` around it: submenus are appended to the
  /// top popover, so a row inside one is never mistaken for the parent's.
  function closeSiblingSubs(list: HTMLDivElement): void {
    list.addEventListener("mouseover", (e) => {
      const row = e.target instanceof Element ? e.target.closest(".rb-pop-item") : null;
      if (!row || row.closest(".rb-pop") !== list) return;
      for (const s of list.querySelectorAll<SubMenuButton>(".rb-pop-subitem")) {
        if (s === row || s.closest(".rb-pop") !== list || !s._sub) continue;
        s._sub.remove(); s._sub = null; s.setAttribute("aria-expanded", "false");
      }
    });
  }

  /// A toolbar control that owns a popup: click it, then move the popup it
  /// opened under the ribbon button. The popup is `position: fixed`, so where it
  /// is drawn is independent of where its owner sits.
  function toolbarPopup(owner: HTMLElement, id: string): void {
    const c = command(id);
    if (!c?.node) return;
    closePop();
    c.node.click();
    const menu = c.node.closest(".menu-wrap")?.querySelector<HTMLElement>(".popmenu:not([hidden])");
    if (menu) place(menu, owner);
  }

  /// Hand the keyboard back to the grid after a ribbon command — unless the
  /// command opened a dialog. Greater Than…, Zoom… and the rest focus their own
  /// field as Excel does; taking it back put typed digits into a cell edit
  /// under the modal and arrow keys onto the selection (XL-UX-037/043).
  function refocusGrid(): void {
    const active = activeEl();
    if (active?.closest?.('[aria-modal="true"]')) return;
    const modal = findEl("oc-modal");
    if (modal && !modal.hidden) return;
    findEl("grid")?.focus({ preventScroll: true });
  }

  /* ── ScreenTips (XL-UX-008) ───────────────────────────────────────────────
   *
   * Excel's, not the browser's: rest on a control for half a second and a card
   * opens under it with the command's name and shortcut in bold and one line
   * saying what it does. It opens at once when the control is reached from
   * the keyboard, and at once when the pointer moves on from a control whose
   * tip is already showing (Excel does not make you wait again while you scan
   * along a row). Mouse-out, Escape and a click put it away.
   *
   * One card per shell, described by `data-tip-title` / `data-tip-desc` on
   * the control, and no `title` anywhere on the ribbon: the native bubble
   * would open a second tip on top of this one. While it shows, the control's
   * `aria-describedby` names it, so a screen reader hears the same line. */

  const SCREENTIP_DELAY = 500;   // Excel's hover delay, in ms
  const SCREENTIP_WARM = 400;    // how long after one closes the next opens at once
  const screenTipId = `rb-screentip-${++screenTipSeq}`;
  let screenTip: HTMLDivElement | null = null;          // the card, built on first use
  let screenFor: HTMLElement | null = null;             // the control it describes
  let screenTimer = 0;
  let screenWarm = 0;            // until when a new tip skips the delay
  let screenMuted: HTMLElement | null = null;           // the control just clicked: no tip until the pointer leaves it

  /// Give a control its ScreenTip. `title` is Excel's bold line ("Bold
  /// (Ctrl+B)"); `desc` the sentence under it.
  function describe(node: HTMLElement, title: string, desc: string): void {
    node.removeAttribute("title");
    node.dataset.tipTitle = title;
    if (desc) node.dataset.tipDesc = desc;
  }
  /// The description a command shows: its own, then the model's table.
  const descriptionOf = (id: string): string => command(id)?.description || DESCRIPTIONS[id] || "";

  function showScreenTip(node: HTMLElement): void {
    window.clearTimeout(screenTimer);
    if (!node.isConnected || !node.dataset.tipTitle || node.getClientRects().length === 0) return;
    // A control whose own menu is open has nothing to explain.
    // The owner can be the control's frame rather than the control: a combo's
    // list belongs to its wrap, while focus — and so the tip — lands on the
    // box inside it, and comes back to the box after every key typed.
    if (node.closest('[aria-expanded="true"]') || openPop?.owner.contains(node)) return;
    if (!screenTip) {
      screenTip = h("div", "rb-screentip");
      screenTip.id = screenTipId;
      screenTip.setAttribute("role", "tooltip");
    }
    if (screenTip.parentNode !== layer()) layer().appendChild(screenTip);
    screenTip.textContent = "";
    screenTip.appendChild(h("div", "rb-screentip-title", node.dataset.tipTitle));
    if (node.dataset.tipDesc) screenTip.appendChild(h("div", "rb-screentip-desc", node.dataset.tipDesc));
    screenTip.hidden = false;
    if (screenFor && screenFor !== node) screenFor.removeAttribute("aria-describedby");
    screenFor = node;
    node.setAttribute("aria-describedby", screenTipId);
    // Under the control, its left edges aligned, kept inside the window.
    const r = node.getBoundingClientRect();
    screenTip.style.left = "0px";
    screenTip.style.top = "0px";
    const w = screenTip.offsetWidth, ht = screenTip.offsetHeight;
    const left = Math.max(4, Math.min(r.left, window.innerWidth - 4 - w));
    const top = r.bottom + 6 + ht <= window.innerHeight - 4 ? r.bottom + 6 : Math.max(4, r.top - 6 - ht);
    screenTip.style.left = `${left}px`;
    screenTip.style.top = `${top}px`;
  }

  function hideScreenTip(): void {
    window.clearTimeout(screenTimer);
    if (screenTip && !screenTip.hidden) {
      screenTip.hidden = true;
      screenWarm = Date.now() + SCREENTIP_WARM;
    }
    screenFor?.removeAttribute("aria-describedby");
    screenFor = null;
  }

  /// Wire a container's controls to the card. Delegated, so a control moved
  /// into a folded group's popover keeps its tip.
  function screenTipZone(zone: HTMLElement): void {
    const tipped = (e: Event): HTMLElement | null => closest(origin(e), "[data-tip-title]");
    zone.addEventListener("pointerover", (e) => {
      const node = tipped(e);
      if (!node || node === screenFor || node === screenMuted || e.pointerType === "touch") return;
      window.clearTimeout(screenTimer);
      const shown = screenTip && !screenTip.hidden;
      if (shown || Date.now() < screenWarm) showScreenTip(node);
      else screenTimer = window.setTimeout(() => showScreenTip(node), SCREENTIP_DELAY);
    });
    zone.addEventListener("pointerout", (e) => {
      const node = tipped(e);
      if (!node || (e.relatedTarget instanceof Node && node.contains(e.relatedTarget))) return;
      if (node === screenMuted) screenMuted = null;
      hideScreenTip();
    });
    zone.addEventListener("pointerdown", (e) => { screenMuted = tipped(e) || null; hideScreenTip(); });
    zone.addEventListener("focusin", (e) => {
      const node = tipped(e);
      // From the keyboard only: a click focuses the button too, and the card
      // it would open is the one the click just put away.
      // A text box matches `:focus-visible` on a click as well, so the
      // control just pressed is excluded by name.
      if (node && node !== screenMuted && node.matches(":focus-visible")) showScreenTip(node);
    });
    zone.addEventListener("focusout", (e) => { if (tipped(e) === screenFor) hideScreenTip(); });
  }

  /* ── Controls ───────────────────────────────────────────────────────────── */

  const sync = new Set<() => void>();   // functions that refresh a control's state

  /// Excel's split button (AutoSum): the face runs the command in one click,
  /// the arrow beside it — under it, on a large button, with the label — drops
  /// the menu. The face is an ordinary button for the command, so it is what
  /// `[data-oc-proxy]` finds and it keeps the command's hidden/enabled rules;
  /// the arrow follows it (XL-UX-041).
  function splitButton(spec: RibbonButtonSpec & { menu: RibbonMenuEntry[] }, size: "l" | "s"): HTMLDivElement {
    const wrap = h("div", `rb-split rb-split-${size}`);
    const face = button({ ...spec, menu: undefined, split: false }, size) as HTMLButtonElement;
    const drop = h("button", `rb-btn rb-split-drop`);
    drop.type = "button";
    drop.dataset.splitOf = spec.id;
    // A ScreenTip, not a native title: two tips must never show (XL-UX-008).
    describe(drop, `${shortLabel(spec.label)} options`, descriptionOf(spec.id));
    drop.setAttribute("aria-label", `${shortLabel(spec.label)} options`);
    drop.setAttribute("aria-haspopup", "true");
    drop.setAttribute("aria-expanded", "false");
    const label = face.querySelector(".rb-label");
    if (label) drop.appendChild(label);
    drop.appendChild(caret());
    drop.addEventListener("click", (e) => { e.stopPropagation(); commandMenu(drop, spec.menu); });
    wrap.append(face, drop);
    sync.add(() => {
      const hide = face.hidden || !spec.menu.some(present);
      if (wrap.hidden !== hide) wrap.hidden = hide;
      if (drop.disabled !== face.disabled) drop.disabled = face.disabled;
    });
    return wrap;
  }

  function button(spec: RibbonButtonSpec, size: "l" | "s"): HTMLElement {
    if (spec.split && spec.menu) return splitButton({ ...spec, menu: spec.menu }, size);
    const b = h("button", `rb-btn rb-${size}`);
    b.type = "button";
    b.dataset.cmd = spec.id;
    b.dataset.ocProxy = spec.id;   // forwards to this command; never owns it
    describe(b, spec.label, descriptionOf(spec.id));
    if (spec.tip) b.dataset.keytip = spec.tip;
    b.setAttribute("aria-label", shortLabel(spec.label));
    b.appendChild(icon(spec.icon, size === "l" ? 24 : 16));
    if (size === "l") b.appendChild(h("span", "rb-label", shortLabel(spec.label)));
    const drops = spec.menu || spec.popup;
    if (drops) { b.appendChild(caret()); b.setAttribute("aria-haspopup", "true"); b.setAttribute("aria-expanded", "false"); }
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      if (spec.popup) toolbarPopup(b, spec.id);
      else if (spec.menu) commandMenu(b, spec.menu);
      else { closePop(); run(spec.id); refocusGrid(); queueSync(); }
    });
    const c = command(spec.id);
    if (!c && !spec.menu) b.hidden = true;
    // A colour control shows its current colour as a bar under the icon, as in
    // Excel, read from the editor's own control so there is one source of it.
    if (spec.popup && /color|border/.test(spec.id)) {
      b.classList.add("rb-swatch");
      sync.add(() => {
        const src = command(spec.id)?.node;
        if (!src) return;
        for (const v of ["--oc-x-border-swatch", "--oc-x-font-swatch", "--oc-x-fill-swatch"]) {
          const val = src.style.getPropertyValue(v);
          if (val && b.style.getPropertyValue("--rb-swatch") !== val) b.style.setProperty("--rb-swatch", val);
        }
      });
    }
    sync.add(() => {
      // A dropdown is only as present as what it drops: when every item is
      // absent or hidden by the rules, the button goes too (an empty menu is
      // worse than none, as `applyCommandRules()` says of the menu bar).
      if (spec.menu) {
        b.hidden = !spec.menu.some(present);
      }
      const cc = command(spec.id);
      if (!cc) return;
      // The editor's rules (read-only, a host's hidden list, a mode's
      // capabilities) decide; a hidden command leaves the ribbon entirely.
      if (!spec.menu) b.hidden = cc.hidden ? cc.hidden() : false;
      // Written only on change, so a sync that changes nothing touches nothing.
      const off = cc.enabled ? !cc.enabled() : false;
      if (b.disabled !== off) b.disabled = off;
      if (cc.checked) {
        const p = cc.checked() ? "true" : "false";
        if (b.getAttribute("aria-pressed") !== p) b.setAttribute("aria-pressed", p);
      }
    });
    return b;
  }

  function combo(spec: RibbonCombo): HTMLDivElement {
    const c = command(spec.id);
    const wrap = h("div", "rb-combo");
    wrap.style.width = `${spec.width}px`;
    const input = h("input", "rb-combo-input");
    input.type = "text";
    input.spellcheck = false;
    input.setAttribute("aria-label", spec.label);
    // On the box and on the frame round it, so the caret has the tip too.
    describe(input, spec.label, descriptionOf(spec.id));
    describe(wrap, spec.label, descriptionOf(spec.id));
    if (spec.tip) input.dataset.keytip = spec.tip;
    input.dataset.cmd = spec.id;
    input.dataset.ocProxy = spec.id;
    if (c?.readOnly) input.readOnly = true;
    const btn = h("button", "rb-combo-caret");
    btn.type = "button";
    btn.tabIndex = -1;
    btn.setAttribute("aria-label", `Show ${spec.label.toLowerCase()} list`);
    btn.appendChild(caret());
    wrap.append(input, btn);
    if (!c) { wrap.hidden = true; return wrap; }

    const commit = (v: string) => { closePop(); c.run(v); queueSync(); refocusGrid(); };
    const list = (filter: string) => popover(wrap, (el) => {
      el.classList.add("rb-combo-list");
      el.style.minWidth = `${Math.max(spec.width, 140)}px`;
      const f = (filter || "").toLowerCase();
      const cur = c.current ? c.current() : "";
      for (const o of c.values ? c.values() : []) {
        if (f && !o.label.toLowerCase().includes(f)) continue;
        const b = h("button", "rb-pop-item", o.label);
        b.type = "button";
        b.setAttribute("role", "option");
        if (o.font) b.style.fontFamily = o.font;
        if (o.label === cur || o.v === cur) b.setAttribute("aria-selected", "true");
        b.addEventListener("mousedown", (e) => e.preventDefault());
        b.addEventListener("click", (e) => { e.stopPropagation(); input.value = o.label; commit(o.v); });
        el.appendChild(b);
      }
    });
    btn.addEventListener("mousedown", (e) => e.preventDefault());
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (openPop?.owner === wrap) { closePop(); return; }
      list("");
      input.focus({ preventScroll: true });
    });
    input.addEventListener("click", (e) => { e.stopPropagation(); if (input.readOnly) list(""); });
    input.addEventListener("focus", () => input.select());
    input.addEventListener("input", () => { if (!input.readOnly) list(input.value); input.focus(); });
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();   // the grid's global handler must not see these
      if (e.key === "Enter") { e.preventDefault(); if (!input.readOnly) commit(input.value.trim()); }
      else if (e.key === "Escape") { e.preventDefault(); closePop(); queueSync(); refocusGrid(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); list(""); }
    });
    sync.add(() => {
      // A combo the command says is off now (Scale while Width or Height fits
      // the page) is greyed, as Excel greys it.
      const off = c.enabled ? !c.enabled() : false;
      if (input.disabled !== off) { input.disabled = off; btn.disabled = off; }
      if (activeEl() === input) return;
      input.value = c.current ? c.current() : "";
    });
    return wrap;
  }

  function rows(spec: RibbonRows): HTMLDivElement {
    const col = h("div", "rb-rows");
    col.dataset.rows = String(spec.rows.length);
    for (const r of spec.rows) {
      const row = h("div", "rb-row");
      for (const it of r) {
        row.appendChild(it.kind === "combo" ? combo(it) : it.kind === "check" ? check(it)
          : it.kind === "heading" ? h("div", "rb-heading", it.label) : button(it, "s"));
      }
      col.appendChild(row);
    }
    return col;
  }

  /// Excel's ribbon check box (Page Layout ▸ Sheet Options' View and Print,
  /// View ▸ Show). A labelled toggle, because a bare icon cannot say which of
  /// two "Gridlines" it is. The state is the command's own `checked()`.
  function check(spec: RibbonCheck): HTMLButtonElement {
    const b = h("button", "rb-check");
    b.type = "button";
    b.dataset.cmd = spec.id;
    b.dataset.ocProxy = spec.id;
    b.setAttribute("role", "checkbox");
    b.setAttribute("aria-checked", "false");
    describe(b, spec.title || spec.label, descriptionOf(spec.id));
    b.append(h("span", "rb-check-box"), h("span", "rb-check-label", spec.label));
    b.addEventListener("click", (e) => { e.stopPropagation(); closePop(); run(spec.id); queueSync(); });
    if (!command(spec.id)) b.hidden = true;
    sync.add(() => {
      const cc = command(spec.id);
      if (!cc) { b.hidden = true; return; }
      b.hidden = cc.hidden ? cc.hidden() : false;
      const off = cc.enabled ? !cc.enabled() : false;
      if (b.disabled !== off) b.disabled = off;
      const on = cc.checked && cc.checked() ? "true" : "false";
      if (b.getAttribute("aria-checked") !== on) b.setAttribute("aria-checked", on);
    });
    return b;
  }

  function group(spec: RibbonGroup): HTMLDivElement {
    const g = h("div", "rb-group");
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", spec.label);
    g.dataset.fold = String(spec.fold ?? 99);
    const items = h("div", "rb-items");
    for (const it of spec.items) items.appendChild(it.kind === "large" ? button(it, "l") : rows(it));
    const cap = h("div", "rb-cap");
    cap.appendChild(h("span", "rb-cap-text", spec.label));
    g.append(items, cap);
    const launcherId = spec.launcher;
    const launcherCmd = launcherId ? command(launcherId) : null;
    if (launcherId && launcherCmd) {
      const l = h("button", "rb-launch");
      l.type = "button";
      // Excel's launcher ScreenTip names the group's settings, Title Case.
      l.setAttribute("aria-label", `${spec.label} Settings`);
      describe(l, `${spec.label} Settings`, `Open ${launcherCmd.label || "the dialog"} for more ${spec.label.toLowerCase()} options.`);
      if (spec.launcherTip) { l.dataset.keytip = spec.launcherTip; l.dataset.keytipRef = `launcher:${spec.label}`; }
      l.appendChild(icon("arrow_down", 10));
      l.addEventListener("click", (e) => { e.stopPropagation(); closePop(); run(launcherId); });
      g.appendChild(l);
    }
    // The folded form: one large button that drops the group's own contents.
    const folded = h("button", "rb-btn rb-l rb-folded");
    folded.type = "button";
    describe(folded, spec.label, `Show the commands in the ${spec.label} group.`);
    if (spec.tip) { folded.dataset.keytip = spec.tip; folded.dataset.keytipRef = `group:${spec.label}`; }
    folded.setAttribute("aria-label", spec.label);
    folded.setAttribute("aria-haspopup", "true");
    folded.setAttribute("aria-expanded", "false");
    folded.append(icon(spec.icon || "more_horizontal", 24), h("span", "rb-label", spec.label), caret());
    folded.addEventListener("click", (e) => {
      e.stopPropagation();
      if (openPop?.owner === folded) { closePop(); return; }
      // The live items move into the popover and back on close, so they keep
      // their listeners and state; they are this chrome's own nodes.
      popover(folded, (el) => { el.classList.add("rb-fold-pop"); el.appendChild(items); }, () => g.insertBefore(items, cap));
    });
    g.insertBefore(folded, items);
    return g;
  }

  /* ── Build ──────────────────────────────────────────────────────────────── */

  let el: RibbonElement | null = null;          // the ribbon
  // KeyTips (XL-UX-009): which level is badged, and the letters typed into a
  // multi-letter KeyTip so far. `null` when none are up.
  let keyTipLevel: KeyTipState | null = null; // { level: "top" | "tab" | "pop", typed: "" }
  let keyTipLayer: HTMLDivElement | null = null; // the badges, drawn over everything
  function closeKeyTips(): void {
    if (!keyTipLevel) return;
    keyTipLevel = null;
    el?.classList.remove("rb-keytips");
    keyTipLayer?.replaceChildren();
  }
  let backstage: HTMLDivElement | null = null;
  let titleBits: HTMLElement[] = [];     // nodes added to the header, removed by stop()
  let cleanups: (() => void)[] = [];
  let syncQueued = false;

  function queueSync(): void {
    if (syncQueued) return;
    syncQueued = true;
    requestAnimationFrame(() => {
      syncQueued = false;
      // Counted for the scroll-cost gate (UX-SHELL-22): a property, not an
      // attribute, so counting is not itself a DOM write.
      if (el) el._syncs = (el._syncs || 0) + 1;
      for (const f of sync) f();
    });
  }

  /// Fold groups, lowest `fold` first, until the active panel fits.
  function fit(panel: HTMLElement | null | undefined): void {
    if (!panel) return;
    for (const g of panel.querySelectorAll(".rb-group.is-folded")) g.classList.remove("is-folded");
    const groups = [...panel.querySelectorAll<HTMLElement>(".rb-group")].sort(
      (a, b) => Number(a.dataset.fold) - Number(b.dataset.fold),
    );
    for (const g of groups) {
      if (panel.scrollWidth <= panel.clientWidth + 1) break;
      g.classList.add("is-folded");
    }
  }

  function buildTitleBar(signal: AbortSignal | undefined): void {
    const header = $(".app-header");
    if (!header) return;
    const logo = header.querySelector(".brand-logo");
    // Quick Access Toolbar: Save, Undo, Redo — Excel's default three.
    const qat = h("div", "rb-qat");
    qat.setAttribute("role", "toolbar");
    qat.setAttribute("aria-label", "Quick Access Toolbar");
    // Save is Excel's first QAT button, and what it does depends on where the
    // document lives: write the file when there is one, otherwise download it in
    // the format it was opened in, otherwise as .xlsx. Hidden only when the mode
    // allows none of them.
    const SAVE_ROUTES = ["file.save", "file.download.same-format-as-opened", "file.download.excel-xlsx"];
    const saveRoute = () => SAVE_ROUTES.find((id) => { const c = command(id); return c && !(c.hidden && c.hidden()); });
    const save = h("button", "rb-btn rb-s");
    save.type = "button";
    describe(save, "Save (Ctrl+S)", descriptionOf("file.save"));
    save.dataset.keytip = QAT_KEYTIPS[0];
    save.setAttribute("aria-label", "Save");
    save.dataset.ocProxy = "file.save";
    save.appendChild(icon("save", 16));
    save.addEventListener("click", (e) => { e.stopPropagation(); const id = saveRoute(); if (id) run(id); refocusGrid(); });
    sync.add(() => { save.hidden = !saveRoute(); });
    qat.appendChild(save);
    for (const [i, [id, ic, label]] of ([["edit.undo", "arrow_undo", "Undo (Ctrl+Z)"], ["edit.redo", "arrow_redo", "Redo (Ctrl+Y)"]] as const).entries()) {
      qat.appendChild(button({ id, icon: ic, label, tip: QAT_KEYTIPS[i + 1] }, "s"));
    }
    screenTipZone(qat);
    (logo ? logo.after(qat) : header.prepend(qat));
    titleBits.push(qat);

    // Search (Alt+Q): every command the registry can run, by name.
    const search = h("div", "rb-search");
    const input = h("input", "rb-search-input");
    input.type = "search";
    input.placeholder = "Search (Alt+Q)";
    input.setAttribute("aria-label", "Search commands");
    input.dataset.keytip = TOP_KEYTIPS.search;
    input.dataset.keytipRef = "search";
    search.append(icon("search", 16), input);
    const results = (q: string) => {
      const f = q.trim().toLowerCase();
      if (!f) { closePop(); return; }
      const words = f.split(/\s+/);
      const hits = allCommands()
        .filter((c) => c.label && words.every((w) => c.label.toLowerCase().includes(w) || c.id.includes(w)))
        .slice(0, 8);
      popover(search, (el2) => {
        el2.classList.add("rb-search-results");
        if (!hits.length) el2.appendChild(h("div", "rb-pop-empty", "No matching commands"));
        for (const c of hits) {
          const b = h("button", "rb-pop-item", c.label);
          b.type = "button";
          b.setAttribute("role", "menuitem");
          if (c.shortcut) b.appendChild(h("span", "rb-pop-key", c.shortcut));
          b.addEventListener("mousedown", (e) => e.preventDefault());
          b.addEventListener("click", (e) => { e.stopPropagation(); closePop(); input.value = ""; run(c.id); refocusGrid(); });
          el2.appendChild(b);
        }
      });
      input.focus();
    };
    input.addEventListener("input", () => results(input.value));
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") { e.preventDefault(); openPop?.el.querySelector<HTMLElement>(".rb-pop-item")?.click(); }
      else if (e.key === "Escape") { e.preventDefault(); closePop(); input.value = ""; refocusGrid(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); openPop?.el.querySelector<HTMLElement>(".rb-pop-item")?.focus(); }
    });
    const right = header.querySelector(".header-right");
    header.insertBefore(search, right);
    titleBits.push(search);
    const altQ = (e: KeyboardEvent) => {
      // Stopped here: on a Mac Alt+Q is "œ", which the grid would otherwise
      // take as the first character of a cell edit and steal focus back.
      if (!owns(e)) return;
      if (e.altKey && (e.key === "q" || e.key === "Q" || e.code === "KeyQ")) { e.preventDefault(); e.stopPropagation(); closeKeyTips(); input.focus(); }
    };
    document.addEventListener("keydown", altQ, { capture: true, signal });
    cleanups.push(() => document.removeEventListener("keydown", altQ, true));

    if (right) {
      // Present only while the mode allows sharing: a host that turns
      // `canShare` off (embedded, WOPI, or later at runtime) takes the button
      // away rather than leaving one that can only refuse.
      const share = h("button", "rb-share");
      share.type = "button";
      share.dataset.ocProxy = "file.share";
      share.dataset.keytip = TOP_KEYTIPS.share;
      share.dataset.keytipRef = "share";
      share.append(icon("share", 16), h("span", null, "Share"));
      share.addEventListener("click", () => run("file.share"));
      right.prepend(share);
      titleBits.push(share);
      const paint = () => {
        const c = command("file.share");
        share.hidden = !c || (c.hidden && c.hidden());
      };
      paint();
      sync.add(paint);
    }
  }

  /// Who else is here. The roster's markup lives in the menu bar, which this
  /// shell parks off-screen — left there, nobody could see a co-editor. It sits
  /// beside Share in the title bar, as in Excel; a host that hides the title bar
  /// (`hide: header`, embedded mode) still gets it, at the end of the tab row,
  /// because who you are working with is not chrome (`UX-CHROME-01`).
  /// Moved, not copied: `renderPresence` keeps its node, and `stop()` puts it
  /// back where it came from.
  function seatPresence(strip: HTMLDivElement): void {
    const presence = findEl("presence");
    if (!presence) return;
    const home = presence.parentNode, next = presence.nextSibling;
    if (home) cleanups.push(() => home.insertBefore(presence, next));
    const seat = () => {
      // Desktop chrome already gives it a visible home in the status bar; two
      // movers would take turns pulling it back and forth.
      if (presence.closest(".bottom-bar")) return;
      const header = $(".app-header");
      const right = header?.querySelector<HTMLElement>(".header-right");
      const shown = Boolean(header && right && getComputedStyle(header).display !== "none");
      const target = shown && right ? right : strip;
      if (presence.parentNode !== target) target[shown ? "prepend" : "append"](presence);
    };
    seat();
    sync.add(seat);
  }

  function buildBackstage(): HTMLDivElement {
    const bs = h("div", "rb-backstage");
    bs.hidden = true;
    bs.setAttribute("role", "dialog");
    bs.setAttribute("aria-label", "File");
    const rail = h("nav", "rb-rail");
    const back = h("button", "rb-back");
    back.type = "button";
    back.title = "Back (Esc)";
    back.setAttribute("aria-label", "Back to the workbook");
    back.appendChild(icon("chevron_left", 18));
    back.addEventListener("click", () => closeBackstage());
    rail.appendChild(back);
    const pane = h("div", "rb-pane");
    bs.append(rail, pane);

    const pages: [string, HTMLButtonElement, HTMLElement][] = [];
    const show = (id: string) => {
      for (const [pid, item, page] of pages) {
        const on = pid === id;
        item.classList.toggle("is-on", on);
        item.setAttribute("aria-current", on ? "page" : "false");
        page.hidden = !on;
      }
    };
    for (const entry of FILE_RAIL) {
      const page = h("section", "rb-page");
      page.hidden = true;
      page.appendChild(h("h1", "rb-page-title", entry.label));
      if (entry.id === "new") {
        const tiles = h("div", "rb-tiles");
        const tile = (ic: string, label: string, fn: () => void) => {
          const t = h("button", "rb-tile");
          t.type = "button";
          const art = h("span", "rb-tile-art");
          art.appendChild(icon(ic, 40));
          t.append(art, h("span", "rb-tile-label", label));
          t.addEventListener("click", () => { closeBackstage(); fn(); });
          tiles.appendChild(t);
        };
        if (command("file.new")) tile("grid", "Blank workbook", () => run("file.new"));
        if (command("file.open")) tile("folder_open", "Open a file", () => run("file.open"));
        page.appendChild(tiles);
      } else if (entry.id === "options") {
        page.appendChild(optionsPage());
      } else {
        let any = false;
        for (const sec of entry.sections || []) {
          const items = sec.items.filter((it) => { const c = command(it.id); return c && !(c.hidden && c.hidden()); });
          if (!items.length) continue;
          any = true;
          const block = h("div", "rb-section");
          if (sec.title) block.appendChild(h("h2", "rb-section-title", sec.title));
          const list = h("div", "rb-page-list");
          for (const it of items) {
            const b = h("button", "rb-page-item");
            b.type = "button";
            b.dataset.ocProxy = it.id;
            const text = h("span", "rb-item-text");
            text.append(h("span", "rb-item-label", it.label), h("span", "rb-item-desc", it.desc));
            b.append(icon(it.icon, 20), text);
            b.addEventListener("click", () => { closeBackstage(); run(it.id); });
            list.appendChild(b);
          }
          block.appendChild(list);
          page.appendChild(block);
        }
        if (!any) continue;
      }
      const item = h("button", "rb-rail-item");
      item.type = "button";
      item.append(icon(entry.icon, 18), h("span", null, entry.label));
      item.addEventListener("click", () => show(entry.id));
      rail.appendChild(item);
      pane.appendChild(page);
      pages.push([entry.id, item, page]);
    }
    bs.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeBackstage(); } });
    if (pages.length) show(pages[0][0]);
    return bs;
  }

  /// A segmented choice — Excel's Options rows are a label and one control.
  function segmented(label: string, options: SegmentedOption[]): HTMLDivElement {
    const row = h("div", "rb-option");
    const name = h("span", "rb-option-label", label);
    const seg = h("div", "rb-seg");
    seg.setAttribute("role", "radiogroup");
    seg.setAttribute("aria-label", label);
    const buttons: [HTMLButtonElement, () => boolean][] = [];
    const paintAll = () => { for (const [b, isOn] of buttons) b.setAttribute("aria-checked", isOn() ? "true" : "false"); };
    for (const o of options) {
      const b = h("button", "rb-seg-btn", o.label);
      b.type = "button";
      b.setAttribute("role", "radio");
      if (o.proxy) b.dataset.ocProxy = o.proxy;
      b.addEventListener("click", () => { o.pick(); paintAll(); });
      buttons.push([b, o.on]);
      seg.appendChild(b);
    }
    paintAll();
    row.append(name, seg);
    return row;
  }

  /// File > Options: Appearance and Ribbon, then the rest of the settings.
  /// Excel keeps the theme here (File ▸ Options ▸ General ▸ Office Theme).
  function optionsPage(): HTMLDivElement {
    const wrap = h("div", "rb-options");
    const appearance = h("div", "rb-section");
    appearance.appendChild(h("h2", "rb-section-title", "Appearance"));
    const theme = ([["view.theme.auto", "Automatic"], ["view.theme.light", "Light"], ["view.theme.dark", "Dark"]] as const)
      .filter(([id]) => command(id))
      // The menu draws its checkmarks only when opened, so the current theme is
      // read from the editor rather than from a menu node.
      .map(([id, label]): SegmentedOption => ({ label, proxy: id, pick: () => run(id),
        on: () => (ed()?.currentTheme?.() ?? "auto") === id.split(".").pop() }));
    if (theme.length) appearance.appendChild(segmented("Theme", theme));
    wrap.appendChild(appearance);

    const ribbon = h("div", "rb-section");
    ribbon.appendChild(h("h2", "rb-section-title", "Ribbon"));
    ribbon.appendChild(segmented("Labels", ([["none", "Icons only"], ["captions", "Group names"], ["full", "Names and labels"]] as const)
      .map(([v, label]): SegmentedOption => ({ label, pick: () => applyLabels(v), on: () => store.get(LABELS_KEY, LABELS_DEFAULT) === v }))));
    wrap.appendChild(ribbon);

    // Excel: File ▸ Options ▸ Trust Center ▸ Trust Center Settings… (MACRO-13).
    if (command("file.trust-center")) {
      const trust = h("div", "rb-section");
      trust.appendChild(h("h2", "rb-section-title", "Trust Center"));
      const list = h("div", "rb-page-list");
      const b = h("button", "rb-page-item");
      b.type = "button";
      b.dataset.ocProxy = "file.trust-center";
      const text = h("span", "rb-item-text");
      text.append(h("span", "rb-item-label", "Trust Center Settings…"), h("span", "rb-item-desc", "Sites this device lets a workbook's macros and custom functions connect to"));
      b.append(icon("shield", 20), text);
      b.addEventListener("click", () => { closeBackstage(); run("file.trust-center"); });
      list.appendChild(b);
      trust.appendChild(list);
      wrap.appendChild(trust);
    }

    if (command("tools.settings")) {
      const more = h("div", "rb-section");
      const list = h("div", "rb-page-list");
      const b = h("button", "rb-page-item");
      b.type = "button";
      b.dataset.ocProxy = "tools.settings";
      const text = h("span", "rb-item-text");
      text.append(h("span", "rb-item-label", "More settings"), h("span", "rb-item-desc", "Scroll speed, accent colour and other editor preferences"));
      b.append(icon("settings", 20), text);
      b.addEventListener("click", () => { closeBackstage(); run("tools.settings"); });
      list.appendChild(b);
      more.appendChild(list);
      wrap.appendChild(more);
    }
    return wrap;
  }

  function applyLabels(v: string): void {
    store.set(LABELS_KEY, v);
    if (!el) return;
    el.classList.toggle("rb-labels-captions", v === "captions" || v === "full");
    el.classList.toggle("rb-labels-full", v === "full");
    fit(el.querySelector<HTMLElement>(".rb-panel:not([hidden])"));
  }

  function openBackstage(): void {
    if (!backstage) return;
    closePop();
    backstage.hidden = false;
    setHostClass("oc-backstage-open", true);
    backstage.querySelector<HTMLElement>(".rb-rail-item.is-on, .rb-rail-item")?.focus();
  }

  function closeBackstage(): void {
    // Closing a page that is not open must not move focus: this runs on every
    // Escape, including the one that cancels a cell edit (UX-SHELL-01).
    if (!backstage || backstage.hidden) return;
    backstage.hidden = true;
    setHostClass("oc-backstage-open", false);
    el?.querySelector<HTMLElement>(".rb-file")?.focus();
  }

  /* ── Phones: Excel mobile's bottom command bar (docs/95, prototype Phone) ── */

  /// Every runnable control on a tab, flattened in ribbon order: what the phone
  /// bar shows as icons and the expanded sheet lists with labels.
  function flatten(tab: RibbonTab): RibbonButtonSpec[] {
    const out: RibbonButtonSpec[] = [];
    const walk = (it: RibbonItem): void => {
      if (it.kind === "rows") { it.rows.forEach((r) => r.forEach(walk)); return; }
      if (it.kind === "combo" || it.kind === "heading") return;
      // A check box is a toggle with no icon of its own; the bar draws it as
      // one and names it in full ("View Gridlines", not "View").
      if (it.kind === "check") { out.push({ ...it, icon: it.icon || "checkbox_checked", label: it.title || it.label }); return; }
      out.push(it);
    };
    for (const g of tab.groups) g.items.forEach(walk);
    return out;
  }

  let mobile: MobileBarElement | null = null;
  function buildMobile(select: (id: string) => void, current: () => string): MobileBarElement {
    const bar: MobileBarElement = h("div", "rb-mobile");
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "Commands");
    const sheet = h("div", "rb-msheet");
    sheet.hidden = true;
    const chips = h("div", "rb-mchips");
    const list = h("div", "rb-mlist");
    sheet.append(chips, list);
    const row = h("div", "rb-mrow");
    const pick = h("button", "rb-mpick");
    pick.type = "button";
    pick.setAttribute("aria-haspopup", "true");
    pick.setAttribute("aria-expanded", "false");
    const pickLabel = h("span");
    pick.append(pickLabel, caret());
    const icons = h("div", "rb-micons");
    row.append(pick, icons);
    bar.append(sheet, row);

    const runItem = (it: RibbonButtonSpec, anchor: HTMLElement) => {
      if (it.popup) toolbarPopup(anchor, it.id);
      else if (it.menu) commandMenu(anchor, it.menu);
      else { run(it.id); refocusGrid(); queueSync(); }
    };
    const paint = () => {
      // Off a phone the bar is not displayed; rebuilding it there is pure cost.
      if (!host.classList.contains("oc-phone")) return;
      const tab = TABS.find((t) => t.id === current()) || TABS[0];
      pickLabel.textContent = tab.label;
      icons.textContent = "";
      list.textContent = "";
      for (const it of flatten(tab)) {
        const c = command(it.id);
        const live = it.menu ? it.menu.some(present) : c && !(c.hidden && c.hidden());
        if (!live) continue;
        const b = h("button", "rb-mbtn");
        b.type = "button";
        b.title = it.label;
        b.setAttribute("aria-label", shortLabel(it.label));
        b.dataset.ocProxy = it.id;
        b.appendChild(icon(it.icon, 22));
        if (c?.checked) b.setAttribute("aria-pressed", c.checked() ? "true" : "false");
        b.addEventListener("click", (e) => { e.stopPropagation(); runItem(it, b); });
        icons.appendChild(b);
        const li = h("button", "rb-mitem");
        li.type = "button";
        li.dataset.cmd = it.id;
        li.append(icon(it.icon, 20), h("span", null, shortLabel(it.label)));
        if (it.menu || it.popup) { li.setAttribute("aria-haspopup", "true"); li.appendChild(icon("chevron_right", 16)); }
        li.addEventListener("click", (e) => { e.stopPropagation(); runItem(it, li); });
        list.appendChild(li);
      }
      // Built once: every sync repaints, and rebuilding the chips each time took
      // keyboard focus out of an open sheet and detached the chip under a finger.
      if (!chips.firstChild) {
        const file = h("button", "rb-mchip", "File");
        file.type = "button";
        file.addEventListener("click", () => { toggle(false); openBackstage(); });
        chips.appendChild(file);
        for (const t of TABS) {
          const chip = h("button", "rb-mchip", t.label);
          chip.type = "button";
          chip.dataset.tab = t.id;
          chip.addEventListener("click", (e) => { e.stopPropagation(); select(t.id); paint(); });
          chips.appendChild(chip);
        }
      }
      for (const chip of chips.querySelectorAll<HTMLElement>("[data-tab]")) {
        chip.setAttribute("aria-pressed", chip.dataset.tab === tab.id ? "true" : "false");
      }
    };
    const toggle = (open: boolean) => {
      sheet.hidden = !open;
      pick.setAttribute("aria-expanded", open ? "true" : "false");
      bar.classList.toggle("is-open", open);
    };
    pick.addEventListener("click", (e) => { e.stopPropagation(); toggle(sheet.hidden); });
    bar._paint = paint;
    bar._toggle = toggle;
    paint();
    return bar;
  }

  async function start(): Promise<RibbonElement | null> {
    if (el) return el;
    await ensureSprite(root);
    const anchor = $(".formula-bar");
    if (!anchor || !anchor.parentElement) return null;
    sync.clear();
    const signal = hasSheetsRoot() ? editorSignal() : undefined;

    const ribbonEl: RibbonElement = h("div", "oc-ribbon");
    el = ribbonEl;
    screenTipZone(ribbonEl);
    const strip = h("div", "rb-tabs");
    const file = h("button", "rb-file", "File");
    file.type = "button";
    file.setAttribute("aria-haspopup", "dialog");
    file.addEventListener("click", () => openBackstage());
    file.dataset.keytip = "F";
    file.dataset.keytipRef = "file";
    const tablist = h("div", "rb-tablist");
    tablist.setAttribute("role", "tablist");
    tablist.setAttribute("aria-label", "Ribbon");
    strip.append(file, tablist);

    const band = h("div", "rb-band");
    const panels = new Map<string, HTMLDivElement>();
    for (const tab of TABS) {
      const t = h("button", "rb-tab", tab.label);
      t.type = "button";
      t.id = `rb-tab-${tab.id}`;
      t.setAttribute("role", "tab");
      t.setAttribute("aria-controls", `rb-panel-${tab.id}`);
      t.dataset.key = tab.key;
      t.dataset.keytip = tab.key;
      t.dataset.keytipRef = `tab:${tab.id}`;
      t.addEventListener("click", () => select(tab.id));
      tablist.appendChild(t);
      const panel = h("div", "rb-panel");
      panel.id = `rb-panel-${tab.id}`;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", t.id);
      panel.hidden = true;
      for (const g of tab.groups) panel.appendChild(group(g));
      band.appendChild(panel);
      panels.set(tab.id, panel);
    }
    const layout = h("button", "rb-layout");
    layout.type = "button";
    layout.appendChild(icon("chevron_down", 14));
    band.appendChild(layout);
    ribbonEl.append(strip, band);
    anchor.parentElement.insertBefore(ribbonEl, anchor);

    buildTitleBar(signal);
    backstage = buildBackstage();
    layer().appendChild(backstage);
    setHostClass("oc-chrome-ribbon", true);

    function select(id: string): void {
      closePop();
      for (const [k, p] of panels) p.hidden = k !== id;
      for (const b of tablist.querySelectorAll<HTMLButtonElement>(".rb-tab")) {
        const on = b.id === `rb-tab-${id}`;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
        b.tabIndex = on ? 0 : -1;
      }
      fit(panels.get(id));
      queueSync();
    }
    ribbonEl._select = select;

    const applyLayout = (v: string) => {
      ribbonEl.classList.toggle("rb-simplified", v === "simplified");
      store.set(LAYOUT_KEY, v);
      fit(ribbonEl.querySelector<HTMLElement>(".rb-panel:not([hidden])"));
    };
    applyLayout(store.get(LAYOUT_KEY, "classic"));

    // ── Ribbon Display Options (XL-UX-093) ──
    // The chevron is Excel's: it collapses the ribbon, it does not change its
    // layout. Its menu carries both, as Excel's does.
    describe(layout, "Ribbon Display Options", "Choose how the ribbon is displayed. Ctrl+F1 shows or hides it.");
    layout.setAttribute("aria-label", "Ribbon Display Options");
    layout.setAttribute("aria-haspopup", "true");
    const tabsOnly = () => ribbonEl.classList.contains("rb-tabs-only");
    const peek = (on: boolean) => ribbonEl.classList.toggle("rb-peek", !!on && tabsOnly());
    const applyDisplay = (v: string) => {
      ribbonEl.classList.toggle("rb-tabs-only", v === "tabs");
      peek(false);
      store.set(DISPLAY_KEY, v);
      // The grid sizes itself on resize; the band's height just moved to it.
      window.dispatchEvent(new Event("resize"));
    };
    ribbonEl._toggleDisplay = () => applyDisplay(tabsOnly() ? "always" : "tabs");
    applyDisplay(store.get(DISPLAY_KEY, "always"));
    layout.addEventListener("click", (e) => {
      e.stopPropagation();
      if (openPop?.owner === layout) { closePop(); return; }
      const items: ([string, () => boolean, () => void] | null)[] = [
        ["Always show Ribbon", () => !tabsOnly(), () => applyDisplay("always")],
        ["Show tabs only", tabsOnly, () => applyDisplay("tabs")],
        null,
        ["Classic ribbon", () => !ribbonEl.classList.contains("rb-simplified"), () => applyLayout("classic")],
        ["Simplified ribbon", () => ribbonEl.classList.contains("rb-simplified"), () => applyLayout("simplified")],
      ];
      popover(layout, (pop) => {
        pop.classList.add("rb-display-pop");
        for (const it of items) {
          if (!it) { pop.appendChild(h("div", "rb-pop-sep")); continue; }
          const [label, on, pick] = it;
          const b = h("button", "rb-pop-item", label);
          b.type = "button";
          b.setAttribute("role", "menuitemradio");
          b.setAttribute("aria-checked", on() ? "true" : "false");
          b.addEventListener("click", (ev) => { ev.stopPropagation(); closePop(); pick(); refocusGrid(); });
          pop.appendChild(b);
        }
      });
    });
    // With tabs only, a tab floats its band over the grid; a second click on
    // the same tab puts it away. A double-click pins or unpins, as in Excel.
    for (const t of tablist.querySelectorAll<HTMLButtonElement>(".rb-tab")) {
      t.addEventListener("click", () => {
        if (!tabsOnly()) return;
        const same = t.classList.contains("is-on") && ribbonEl.classList.contains("rb-peek");
        peek(!same);
      });
      t.addEventListener("dblclick", () => {
        applyDisplay(tabsOnly() ? "always" : "tabs");
        select(t.id.replace("rb-tab-", ""));
      });
    }
    // A command run from the floating band puts it away; opening a menu or
    // typing into a box does not (Excel's behaviour).
    band.addEventListener("click", (e) => {
      if (!ribbonEl.classList.contains("rb-peek")) return;
      const b = e.target instanceof Element ? e.target.closest("button") : null;
      if (!b || b === layout || b.getAttribute("aria-haspopup") === "true" || b.classList.contains("rb-folded")) return;
      window.setTimeout(() => peek(false), 0);
    });
    const onPeekOutside = (e: MouseEvent) => {
      if (!ribbonEl.classList.contains("rb-peek")) return;
      const t = origin(e);
      if (closest(t, ".rb-display-pop")) return;
      if (closest(t, ".rb-pop")) { window.setTimeout(() => peek(false), 0); return; }   // a menu item ran
      if (closest(t, ".oc-ribbon")) return;
      peek(false);
    };
    document.addEventListener("click", onPeekOutside, { capture: true, signal });
    cleanups.push(() => document.removeEventListener("click", onPeekOutside, true));
    applyLabels(store.get(LABELS_KEY, LABELS_DEFAULT));

    // Arrow keys move between tabs; the band is reached with Tab.
    tablist.addEventListener("keydown", (e) => {
      const tabs = [...tablist.querySelectorAll<HTMLButtonElement>(".rb-tab")];
      const active = activeEl();
      const i = active instanceof HTMLButtonElement ? tabs.indexOf(active) : -1;
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (i < 0 || !step) return;
      e.preventDefault();
      const next = tabs[(i + step + tabs.length) % tabs.length];
      next.focus();
      next.click();
    });

    // ── KeyTips, every level (XL-UX-009) ──
    //
    // Excel's path: Alt badges File, the tabs, Search and the Quick Access
    // Toolbar's digits; a tab's letter switches to it and badges every control
    // on it; the control's letters run it (Alt H B: Borders, Alt H F C: Font
    // Color). A KeyTip of two letters keeps only the badges that start with
    // the first, and waits. Escape steps back one level: the typed letters,
    // then the tab's level, then the KeyTips themselves. A folded group's
    // KeyTip opens it and badges what is inside.
    //
    // While they are up every key is theirs, taken in the capture phase: a
    // letter that reached the grid would start a cell edit with it, which is
    // what the first level used to do with every tab letter it was given.
    let altAlone = false;   // a lone Alt is down: its release raises the KeyTips
    const tipLayer = h("div", "rb-keytip-layer");
    keyTipLayer = tipLayer;
    ribbonEl.appendChild(tipLayer);
    const rendered = (n: Element): boolean => n.getClientRects().length > 0 && !n.closest("[hidden]");
    /// The controls the current level badges, as `[node, KeyTip]`.
    const keyTipTargets = (): [HTMLElement, string][] => {
      if (!keyTipLevel) return [];
      let nodes: Iterable<HTMLElement>;
      if (keyTipLevel.level === "top") {
        const header = $(".app-header");
        nodes = [file, ...tablist.querySelectorAll<HTMLElement>(".rb-tab"), ...(header ? header.querySelectorAll<HTMLElement>(".rb-qat [data-keytip], .rb-search [data-keytip], .rb-share[data-keytip]") : [])];
      } else if (keyTipLevel.level === "pop") {
        nodes = openPop ? openPop.el.querySelectorAll<HTMLElement>("[data-keytip]") : [];
      } else {
        nodes = ribbonEl.querySelector(".rb-panel:not([hidden])")?.querySelectorAll<HTMLElement>("[data-keytip]") || [];
      }
      const out: [HTMLElement, string][] = [];
      for (const n of nodes) {
        if (rendered(n) && n.dataset.keytip) out.push([n, n.dataset.keytip]);
      }
      return out;
    };
    const drawKeyTips = () => {
      tipLayer.replaceChildren();
      if (!keyTipLevel) return;
      const typed = keyTipLevel.typed;
      for (const [n, key] of keyTipTargets()) {
        if (!key.startsWith(typed)) continue;
        // On the layer, not inside the control: a badge inside a button is
        // clipped by the band's overflow and becomes part of its text.
        const r = n.getBoundingClientRect();
        const badge = h("span", "rb-tip", key);
        badge.dataset.target = n.dataset.keytipRef || n.dataset.cmd || n.dataset.ocProxy || "";
        if (isDisabled(n)) badge.classList.add("is-off");
        badge.style.left = `${Math.round(r.left + r.width / 2)}px`;
        badge.style.top = `${Math.round(r.bottom - 8)}px`;
        tipLayer.appendChild(badge);
      }
    };
    const showKeyTips = (level: "top" | "tab" | "pop") => {
      hideScreenTip();
      keyTipLevel = { level, typed: "" };
      ribbonEl.classList.add("rb-keytips");
      drawKeyTips();
    };
    const enterTab = (id: string) => {
      ribbonEl._select?.(id);
      if (tabsOnly()) peek(true);
      showKeyTips("tab");
    };
    /// Run what a KeyTip names. A folded group opens and its contents are the
    /// next level; anything else ends the KeyTips, as in Excel.
    const activateKeyTip = (n: HTMLElement) => {
      const ref = n.dataset.keytipRef || "";
      if (isDisabled(n)) return;   // shown, as Excel shows it, but it does nothing
      if (ref === "file") { closeKeyTips(); openBackstage(); return; }
      if (ref.startsWith("tab:")) { enterTab(ref.slice(4)); return; }
      if (ref.startsWith("group:")) { n.click(); showKeyTips("pop"); return; }
      closeKeyTips();
      if (n instanceof HTMLInputElement) {
        // A box (Font, Font Size, Number Format, Search) takes the focus; one
        // that is a list and nothing else drops it, as Alt H N does in Excel.
        n.focus();
        if (n.readOnly) n.click();
        return;
      }
      n.click();
    };
    /// The KeyTip letter a key types: its character, or with Alt held on a
    /// layout where Alt changes the character, the physical key's.
    const keyTipChar = (e: KeyboardEvent): string | null => {
      if (e.key && e.key.length === 1 && /[a-z0-9]/i.test(e.key)) return e.key.toUpperCase();
      const m = /^(?:Key([A-Z])|Digit([0-9]))$/.exec(e.code || "");
      return m ? (m[1] || m[2]) : null;
    };
    const keyTipBack = () => {
      if (!keyTipLevel) return;
      if (keyTipLevel.typed) { keyTipLevel.typed = ""; drawKeyTips(); return; }
      if (keyTipLevel.level === "pop") { closePop(); showKeyTips("tab"); return; }
      if (keyTipLevel.level === "tab") { peek(false); showKeyTips("top"); return; }
      closeKeyTips();
    };
    // macOS Option+letter types a character; there the chord stays the text's.
    const macLike = /Mac|iPhone|iPad/.test(navigator.platform || "");
    // A dialog's keys are the dialog's: Alt+letter there is its own business.
    const inDialog = (e: Event) => [...$$('[aria-modal="true"]')].some(rendered) || !!closest(origin(e), '[role="dialog"], [aria-modal]');
    const onKeyTipKey = (e: KeyboardEvent) => {
      // Any key with Alt down makes it a modifier, not a lone Alt. Here, in the
      // capture phase, because a handler further on may stop the key: Alt+Q's
      // does, and its Alt's release then raised the KeyTips over the search
      // box, which took the query's letters.
      if (e.key !== "Alt") altAlone = false;
      if (!owns(e)) return;
      // Any key puts a ScreenTip away, as in Excel; one reached by Tab opens
      // again on the control the key moves to.
      hideScreenTip();
      if (!keyTipLevel) {
        // Alt held with a tab's letter is the same path in one stroke (Alt+H).
        if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || macLike || inDialog(e)) return;
        const k = keyTipChar(e);
        const tab = k && TABS.find((t) => t.key === k);
        if (k === "F") { e.preventDefault(); e.stopPropagation(); altAlone = false; openBackstage(); return; }
        if (!tab || host.classList.contains("oc-phone")) return;
        e.preventDefault();
        e.stopPropagation();
        altAlone = false;
        enterTab(tab.id);
        return;
      }
      if (e.key === "Alt" || e.key === "Shift") return;   // a lone Alt's release closes them (onKeyUp)
      altAlone = false;
      if (e.ctrlKey || e.metaKey) { closeKeyTips(); return; }
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); keyTipBack(); return; }
      const k = keyTipChar(e);
      // Any other key (an arrow, Tab, Enter) leaves the KeyTips and does its
      // own work.
      if (!k) { closeKeyTips(); return; }
      e.preventDefault();
      e.stopPropagation();
      const typed = keyTipLevel.typed + k;
      const hits = keyTipTargets().filter(([, key]) => key.startsWith(typed));
      if (!hits.length) return;   // a letter that names nothing is ignored, as in Excel
      const exact = hits.find(([, key]) => key === typed);
      if (exact) { activateKeyTip(exact[0]); return; }
      keyTipLevel.typed = typed;
      drawKeyTips();
    };
    document.addEventListener("keydown", onKeyTipKey, { capture: true, signal });
    cleanups.push(() => document.removeEventListener("keydown", onKeyTipKey, true));
    // A click anywhere, a resize, or the window losing focus ends them.
    const endKeyTips = () => closeKeyTips();
    document.addEventListener("pointerdown", endKeyTips, { capture: true, signal });
    window.addEventListener("resize", endKeyTips, { signal });
    window.addEventListener("blur", endKeyTips, { signal });
    cleanups.push(() => {
      document.removeEventListener("pointerdown", endKeyTips, true);
      window.removeEventListener("resize", endKeyTips);
      window.removeEventListener("blur", endKeyTips);
    });
    // Shown on the *release* of a lone Alt, as Excel does, so Alt as a modifier
    // (Alt+=, Alt+Enter, Alt+Q) never raises them or loses its keystroke. A
    // second lone Alt puts them away.
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Alt" && altAlone && owns(e)) {
        altAlone = false;
        // A dialog's Alt is the dialog's: the ribbon's letters over it would
        // take every key its fields are typed with.
        if (!keyTipLevel && inDialog(e)) return;
        if (keyTipLevel) closeKeyTips(); else showKeyTips("top");
      }
    };
    document.addEventListener("keyup", onKeyUp, { signal });
    cleanups.push(() => document.removeEventListener("keyup", onKeyUp));
    const onKey = (e: KeyboardEvent) => {
      // Another editor's keystroke, or the host page's own, is not ours: two
      // embeds must not both raise KeyTips, and a host's Escape must not close
      // a File page it cannot see is open.
      if (!owns(e)) { altAlone = false; return; }
      if (e.key === "Alt") { if (!e.repeat) altAlone = true; return; }
      altAlone = false;
      if (e.key === "F1" && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        el?._toggleDisplay?.();
        return;
      }
      if (e.key === "Escape") {
        if (openPop) { e.preventDefault(); closePop(); refocusGrid(); return; }
        if (el?.classList.contains("rb-peek")) { e.preventDefault(); el.classList.remove("rb-peek"); refocusGrid(); return; }
        // The editor's own context, sheet-tab and Name Manager menus open as
        // `#sheet-ctx` and only an outside click closed them (UX-SHELL-09).
        const ctx = findEl("sheet-ctx");
        if (ctx) { e.preventDefault(); ctx.remove(); refocusGrid(); return; }
        // A toolbar popup the ribbon opened and re-anchored (colours, borders,
        // orientation, merge) closes the same way (fit-gap XL-UX-004).
        const tbPop = [...$$(".toolbar .popmenu")].filter((m) => !m.hidden);
        if (tbPop.length) { e.preventDefault(); for (const m of tbPop) m.hidden = true; refocusGrid(); return; }
        closeBackstage();
        return;
      }
    };
    document.addEventListener("keydown", onKey, { signal });
    cleanups.push(() => document.removeEventListener("keydown", onKey));

    // `origin`, not `target`: a click inside an embedded popover reaches this
    // listener retargeted to the host element, which the popover does not
    // contain, and every click on it would have closed it.
    const onDocClick = (e: MouseEvent) => { if (openPop && !openPop.el.contains(origin(e))) closePop(); };
    document.addEventListener("click", onDocClick, { signal });
    cleanups.push(() => document.removeEventListener("click", onDocClick));

    let fitQueued = false;
    const onResize = () => {
      if (fitQueued) return;
      fitQueued = true;
      requestAnimationFrame(() => { fitQueued = false; closePop(); fit(el?.querySelector<HTMLElement>(".rb-panel:not([hidden])")); });
    };
    window.addEventListener("resize", onResize, { signal });
    cleanups.push(() => window.removeEventListener("resize", onResize));
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(onResize);
      ro.observe(ribbonEl);
      cleanups.push(() => ro.disconnect());
      signal?.addEventListener("abort", () => ro.disconnect(), { once: true });
    }

    // State follows the editor: selection moves, edits, undo/redo, and any
    // toolbar toggle changing its pressed/disabled state.
    const editorApi = ed();
    for (const name of ["selectionChanged", "cellsChanged", "undoStateChanged"]) {
      const off = editorApi?.on?.(name, queueSync);
      if (typeof off === "function") cleanups.push(off);
    }
    document.addEventListener("oc:command-rules", queueSync, { signal });
    cleanups.push(() => document.removeEventListener("oc:command-rules", queueSync));
    // Only a value that actually changed is news. The editor rewrites these
    // attributes on every frame, a scroll included, and each same-value write is
    // still a mutation record — reacting to those re-synced the whole ribbon (and
    // rebuilt the phone bar) on every frame of a scroll (UX-SHELL-22).
    const obs = new MutationObserver((records) => {
      if (records.some((m) => m.attributeName != null && m.target instanceof Element && m.oldValue !== m.target.getAttribute(m.attributeName))) queueSync();
    });
    for (const n of $$(".toolbar [data-oc-command], #menubar [data-oc-command]")) {
      obs.observe(n, { attributes: true, attributeOldValue: true, attributeFilter: ["disabled", "aria-pressed", "aria-checked", "class", "style"] });
    }
    cleanups.push(() => obs.disconnect());

    // Phones get Excel mobile's bottom bar instead of the ribbon band.
    let currentTab = TABS[0].id;
    const realSelect = select;
    ribbonEl._select = (id: string) => { currentTab = id; realSelect(id); mobile?._paint?.(); };
    mobile = buildMobile((id) => ribbonEl._select?.(id), () => currentTab);
    ($(".bottom-bar") || layer().lastElementChild)?.after(mobile);
    // The page is a phone when the window is one. An embedded editor is a phone
    // when *its box* is one: 400px of somebody's dashboard on a desktop monitor
    // has the room of a phone, and a media query, which only ever measures the
    // window, would draw the desktop band into it. Its own box also refolds the
    // ribbon's groups, since a host resizing its slot fires no window resize.
    const applyPhone = (on: boolean) => {
      setHostClass("oc-phone", on);
      mobile?._paint?.();   // it skips painting off a phone, so paint on arrival
    };
    if (page) {
      const phone = window.matchMedia("(max-width: 600px)");
      const onPhone = () => applyPhone(phone.matches);
      phone.addEventListener("change", onPhone, { signal });
      cleanups.push(() => phone.removeEventListener("change", onPhone));
      onPhone();
    } else {
      const narrow = () => host.getBoundingClientRect().width <= 600;
      let wasPhone: boolean | null = null;
      const ro = new ResizeObserver(() => {
        const now = narrow();
        if (now !== wasPhone) { wasPhone = now; applyPhone(now); }
        onResize();
      });
      ro.observe(host);
      cleanups.push(() => ro.disconnect());
      wasPhone = narrow();
      applyPhone(wasPhone);
    }
    for (const t of tablist.querySelectorAll<HTMLButtonElement>(".rb-tab")) {
      t.addEventListener("click", () => { currentTab = t.id.replace("rb-tab-", ""); mobile?._paint?.(); });
    }
    sync.add(() => mobile?._paint?.());
    seatPresence(strip);

    select(TABS[0].id);
    return ribbonEl;
  }

  function stop(): void {
    closePop();
    closeKeyTips();
    keyTipLayer = null;
    hideScreenTip();
    screenTip?.remove();
    screenTip = null;
    for (const f of cleanups.splice(0)) { try { f(); } catch { /* best effort */ } }
    for (const n of titleBits.splice(0)) n.remove();
    mobile?.remove();
    mobile = null;
    setHostClass("oc-phone", false);
    backstage?.remove();
    backstage = null;
    el?.remove();
    el = null;
    sync.clear();
    setHostClass("oc-chrome-ribbon", false);
    setHostClass("oc-backstage-open", false);
  }
  return { host, start, stop };
}

/// Build the shell for one editor. `root` is the `Document` or the embed's
/// `ShadowRoot`; `host` carries the chrome classes (defaults: `<html>` for the
/// page, the shadow root's host otherwise); `editor` is the editor's module
/// namespace for its events (defaults to `window.opencalcEditor`, the page's).
export async function start({ root, host, editor }: RibbonStartOptions = {}): Promise<RibbonElement | null> {
  const resolvedRoot: RibbonRoot = root ?? htmlEl();
  let s = shells.get(resolvedRoot);
  if (!s) {
    const resolvedHost =
      host ||
      (resolvedRoot instanceof ShadowRoot
        ? (resolvedRoot.host as HTMLElement)
        : htmlEl());
    s = createShell({ root: resolvedRoot, host: resolvedHost, editor });
    shells.set(resolvedRoot, s);
  }
  watchPointer();
  return s.start();
}

export function stop(root?: RibbonRoot): void {
  const resolvedRoot = root ?? (hasSheetsRoot() ? htmlEl() : null);
  if (!resolvedRoot) return;
  const s = shells.get(resolvedRoot);
  if (!s) return;
  s.stop();
  shells.delete(resolvedRoot);
}

export function toggle(on: boolean, opts?: RibbonStartOptions): void { if (on) void start(opts); else stop(opts?.root); }

/// For gates: what the ribbon names and the registry cannot run.
export function missingCommandsForTest(): string[] {
  const out: string[] = [];
  const walk = (it: RibbonItem): void => {
    if (it.kind === "rows") { it.rows.forEach((r) => r.forEach(walk)); return; }
    if (it.kind === "heading") return;
    if (!("menu" in it && it.menu) && !command(it.id)) out.push(it.id);
    if ("menu" in it && it.menu) menuIds(it.menu, (m) => { if (!command(m)) out.push(m); });
  };
  for (const t of TABS) for (const g of t.groups) { g.items.forEach(walk); if (g.launcher && !command(g.launcher)) out.push(g.launcher); }
  for (const r of FILE_RAIL) for (const sec of r.sections || []) for (const it of sec.items) if (!command(it.id)) out.push(it.id);
  for (const c of OPTIONS_COMMANDS) if (!command(c)) out.push(c);
  return [...new Set(out)];
}
