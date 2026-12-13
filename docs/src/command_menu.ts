// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Rendering and driving a list of commands as rows: the compact chrome's menu
// bar, and the ribbon chrome's File page.
//
// These were one hand-written block inside `main.js` that only the menu bar
// used. Collapsing the editor's two competing navigation systems into one
// (`109` UX-014, docs/122) gave the same roster a SECOND rendering — the File
// tab's page — and two renderers of one command list is how the two surfaces
// would drift into offering different things. So the row builder lives here
// once and both callers use it, which is the same argument `INSERT_SURFACE`
// already makes for enablement: one declaration, one implementation, several
// faces.
//
// It is also the HF-085 direction: ~150 lines of behaviour that a test could
// previously reach only by loading the whole 17.8k-line module.
//
// Nothing here knows what a command DOES. The caller supplies the live command
// descriptors — `{id, label, shortcut, enabled, disabledReason, run}` — and the
// shortcut formatter, so gating and activation stay single-sourced in `main.js`
// with the state they read.
//
// ---- A band is a NAMED GROUP, not a rule -----------------------------------
//
// Every band renders as an element with `role="group"` carrying the band's name
// — as `aria-label` in a dropdown, as `aria-labelledby` pointing at the visible
// `<h3>` on the File page. The hairline between bands is drawn by CSS on the
// group's own top edge; there is no `role="separator"` element any more, and
// that is a deliberate choice between the two shapes ARIA offers:
//
//   * `role="separator"` announces "separator" and stops. It tells a screen
//     reader that a boundary exists and nothing about what changed across it,
//     which is the "visual line that says nothing" half-feature.
//   * `role="group"` with a name announces "Clipboard, group" as the reader
//     arrives, which is the same information the hairline plus the band's
//     position gives a sighted reader. With that name present a separator
//     between two named groups is redundant — it would announce every boundary
//     twice — so the rule became presentation and the group became the
//     structure.
//
// A group element is not focusable and is not a `.app-menu-item`, so the
// keyboard walk, the type-ahead and the light-dismiss contract in
// `createMenuBar` below are unchanged: they query ROWS, and rows are now one
// level deeper in the tree rather than fewer or differently shaped.
import { t } from "./i18n";
import { editorSignal } from "./dom_root";
import { reflectControl } from "./control_state";
import { commit, currentScope, defineLocal, defineSlice, type DocsScope } from "./scope";

/** One live command descriptor, as the caller's registry carries it. */
export interface MenuCommand {
  id: string;
  label: string;
  shortcut?: string;
  enabled?: boolean | null;
  disabledReason?: string;
  checked?: boolean;
  radio?: boolean;
  run: () => void;
}

/** One named band of command ids. */
export interface CommandSection {
  nameKey: string;
  ids: string[];
  submenu?: boolean;
}

/** One command row as it renders. */
export interface CommandRowView {
  kind: "command";
  key: string;
  id: string;
  label: string;
  hint: string;
  role: "menuitem" | "menuitemradio" | "menuitemcheckbox";
  checked?: boolean;
  disabled: boolean;
  title?: string;
  run: () => void;
}

/** One File-page category row as it renders: it selects a pane. */
export interface CategoryRowView {
  kind: "category";
  key: string;
  id: string;
  label: string;
  itemClass: string;
  selected: boolean;
  covers?: string;
  select: () => void;
}

export type CommandRowItem = CommandRowView | CategoryRowView;

/** One named band as it renders: a group of rows, or (in a dropdown) a row that folds them behind a flyout. */
export interface CommandBandView {
  index: number;
  nameKey: string;
  name: string;
  submenu: boolean;
  rows: CommandRowItem[];
}

/** One surface's rows: the menu bar's popover (`appMenu`) or the File page's rail (`filePage`). */
export interface CommandRowsView {
  itemClass: string;
  headings: boolean;
  bands: CommandBandView[];
  /** The band whose flyout is open, by its `nameKey`. */
  flyout: string | null;
}

export const commandRowsSlice = defineSlice("commandRows", () => ({
  surfaces: {} as Readonly<Record<string, CommandRowsView>>,
}));

/** The rendered rows, flyouts and parents of each surface, for focus and placing: `rows` by `surface:key`. */
export const commandRowsLocal = defineLocal("commandRows", () => ({
  rows: new Map<string, HTMLElement>(),
  parents: new Map<string, HTMLElement>(),
  flyouts: new Map<string, HTMLElement>(),
  pointerover: new Map<string, (key: string, parent: boolean, inFlyout: boolean) => void>(),
  parentClick: new Map<string, (nameKey: string) => void>(),
}));

export type RowReplacement = CategoryRowView | typeof SKIP_ROW | null | undefined;

export interface RenderCommandRowsOptions {
  itemClass: string;
  headings?: boolean;
  formatShortcut: (shortcut: string | undefined) => string;
  onRun: (command: MenuCommand) => void;
  rowFor?: (id: string, ids: string[], index: number) => RowReplacement;
}

function setSurface(scope: DocsScope, surface: string, patch: Partial<CommandRowsView>): void {
  commandRowsSlice.set(scope, (state) => {
    const current = state.surfaces[surface] ?? { itemClass: "", headings: false, bands: [], flyout: null };
    return { surfaces: { ...state.surfaces, [surface]: { ...current, ...patch } } };
  });
}

/**
 * Renders `sections` (named bands of command ids) into `host` as activatable
 * rows, skipping any id the registry does not offer.
 *
 * A row carries its command id in `data-command` so a surface's membership is
 * readable from the DOM — which is what lets the reachability guard compare what
 * a surface OFFERS against the whole registry, rather than sampling labels.
 *
 * O(rows). `byId` is a Map so this never rescans the registry per id: the
 * registry is rebuilt per open and a linear `find` inside this loop would make
 * opening a menu O(commands²).
 *
 * @param {string} surface the surface whose rows are replaced.
 * @param {{nameKey: string, ids: string[]}[]} sections bands, in render order.
 * @param {Map<string, object>} byId the live registry, id → descriptor.
 * @param {object} options
 * @param {string} options.itemClass class for each row.
 * @param {boolean} [options.headings] print each band's name as a visible
 *   `<h3>` (the File page) instead of only naming the group (a dropdown).
 * @param {(shortcut: string|undefined) => string} options.formatShortcut
 * @param {(command: object) => void} options.onRun invoked for an enabled row.
 * @returns {number} how many rows were rendered, so a caller can tell an empty
 *   surface from a full one without re-reading the DOM.
 */
export function renderCommandRows(
  surface: string,
  sections: readonly CommandSection[],
  byId: Map<string, MenuCommand>,
  options: RenderCommandRowsOptions,
  scope: DocsScope = currentScope(),
): number {
  const { itemClass, headings, formatShortcut, onRun, rowFor } = options;
  const bands: CommandBandView[] = [];
  let rendered = 0;
  sections.forEach((section, index) => {
    const ids = section.ids;
    // A band can carry rows that are not commands — the File page's category
    // rows, which select a pane instead of running one. A category row takes
    // the PLACE of the command it stands in for rather than being appended
    // after the band, so the two File surfaces list the same things in the
    // same order; `SKIP_ROW` is how one category row speaks for several
    // commands (Export, for the six formats behind it).
    const rows: CommandRowItem[] = [];
    for (const id of ids) {
      const replacement = rowFor?.(id, ids, index);
      if (replacement === SKIP_ROW) continue;
      if (replacement) {
        rows.push(replacement);
        continue;
      }
      const command = byId.get(id);
      if (command) rows.push(commandRow(command, { itemClass, formatShortcut, onRun }));
    }
    // An empty band prints nothing at all — not a heading over blank space, and
    // not a hairline with no rows under it. Bands go empty legitimately: the
    // outline row is absent when the host withheld the rail.
    if (!rows.length) return;

    // A band declared `submenu` folds behind one row — but only in a DROPDOWN.
    // The File page passes `headings`, and a full window has the room to show
    // the group, which is why it prints a heading where the dropdown prints a
    // name. Folding there would hide rows that already fit.
    const submenu = !!section.submenu && !headings;
    bands.push({ index, nameKey: section.nameKey, name: t(section.nameKey), submenu, rows });
    rendered += rows.length;
  });
  commit(() => setSurface(scope, surface, { itemClass, headings: !!headings, bands, flyout: null }));
  return rendered;
}


/** One row. Disabled rows keep their reason in `title`, which is the only
 *  channel a disabled button has — it takes no focus and fires no events. */
function commandRow(
  command: MenuCommand,
  {
    itemClass,
    formatShortcut,
    onRun,
  }: Pick<RenderCommandRowsOptions, "itemClass" | "formatShortcut" | "onRun">,
): CommandRowView {
  // A row that carries a state says so to a screen reader: `checked` makes it
  // a radio or a checkbox item with `aria-checked`, and the hint column shows
  // the tick a sighted reader needs (View ▸ Page display ▸ PDF layout, UX-051).
  // Rows without a `checked` field are plain items, as before.
  const stateful = typeof command.checked === "boolean";
  const disabled = command.enabled === false;
  return {
    kind: "command",
    key: command.id,
    id: command.id,
    label: command.label,
    hint: stateful && command.checked && !command.shortcut ? "✓" : formatShortcut(command.shortcut),
    role: stateful ? (command.radio ? "menuitemradio" : "menuitemcheckbox") : "menuitem",
    checked: stateful ? command.checked : undefined,
    disabled,
    // Only when it is actually refused. A reason on an ENABLED row is a lie in the
    // other direction: `file.print` is granted to a `readonly` host and was still
    // titled "The host has not granted this", because this line ignored the state
    // the line above it had just computed. The hint column in the palette already
    // got this right (`c.enabled === false ? …`); the tooltip did not.
    title: disabled && command.disabledReason ? command.disabledReason : undefined,
    run: () => {
      if (command.enabled === false) return;
      onRun(command);
    },
  };
}

/**
 * The compact chrome's menu bar: a row of buttons, one popover, and the
 * keyboard contract a menu bar owes (arrows within and between menus, Home/End,
 * Escape, hover-to-switch once open, light dismiss).
 *
 * Returned rather than wired as a side effect so `main.js` can hand over the
 * three things only it knows — the live registry, the taxonomy and the shortcut
 * formatter — and keep the state those read.
 *
 * @param {object} deps
 * @param {HTMLElement} deps.bar the `nav` holding `.app-menu-button`s.
 * @param {HTMLElement} deps.popover the shared popover element.
 * @param {(name: string) => {nameKey: string, ids: string[]}[]} deps.sectionsFor
 *   the menu's taxonomy, as named bands.
 * @param {() => Map<string, object>} deps.registry live descriptors by id.
 * @param {(shortcut: string|undefined) => string} deps.formatShortcut
 * @returns {{open: Function, close: Function, isOpen: () => boolean, activeMenu: () => string|null}}
 */
export interface MenuBarDeps {
  bar: HTMLElement;
  popover: HTMLElement;
  sectionsFor: (name: string) => readonly CommandSection[];
  registry: () => Map<string, MenuCommand>;
  formatShortcut: (shortcut: string | undefined) => string;
}

export interface MenuBar {
  open: (name: string | undefined, options?: { focusFirst?: boolean }) => void;
  close: (options?: { restoreFocus?: boolean }) => void;
  isOpen: () => boolean;
  activeMenu: () => string | null;
}

/** The menu bar's popover: whether it shows, and its name while it does (null: the markup's own). */
export const appMenuSlice = defineSlice("appMenu", () => ({ open: false, label: null as string | null }));

/** The popover's keys, for the element `AppMenuPopover` renders. */
export const appMenuHooks = defineLocal("appMenu", () => ({ keydown: null as ((event: KeyboardEvent) => void) | null }));

const SURFACE = "appMenu";

export function createMenuBar({ bar, popover, sectionsFor, registry, formatShortcut }: MenuBarDeps): MenuBar {
  const scope = currentScope();
  const signal = editorSignal();
  const local = commandRowsLocal(scope);
  const buttons = [...bar.querySelectorAll<HTMLButtonElement>(".app-menu-button")];
  let activeMenu: string | null = null;
  let activeTrigger: HTMLButtonElement | null = null;
  const view = (): CommandRowsView | undefined => commandRowsSlice.get(scope).surfaces[SURFACE];
  const rowEl = (key: string) => local.rows.get(`${SURFACE}:${key}`) ?? null;
  const parentEl = (nameKey: string) => local.parents.get(`${SURFACE}:${nameKey}`) ?? null;
  const flyoutEl = (nameKey: string) => local.flyouts.get(`${SURFACE}:${nameKey}`) ?? null;
  const isOpen = () => appMenuSlice.get(scope).open;

  // Visible rows only. A closed flyout carries `hidden`, so its rows are out of
  // the walk exactly as they are out of the accessibility tree — one state, not
  // two lists that can disagree. `closest` rather than a descendant selector
  // because a flyout may hold a row of any kind.
  const focusable = (): HTMLElement[] => {
    const current = view();
    const out: HTMLElement[] = [];
    for (const band of current?.bands ?? []) {
      if (band.submenu) {
        const parent = parentEl(band.nameKey);
        if (parent) out.push(parent);
        if (current?.flyout !== band.nameKey) continue;
      }
      for (const row of band.rows) {
        if (row.kind === "command" && row.disabled) continue;
        const el = rowEl(row.key);
        if (el) out.push(el);
      }
    }
    return out;
  };

  /** The open flyout, if one is. Only ever one: opening a sibling closes it. */
  const openFlyout = () => view()?.flyout ?? null;

  /** Opens or closes one submenu. Closing returns focus to its parent row, which
   *  is what Left and Escape owe a reader who opened it by keyboard.
   *
   *  `focusInto: false` is the HOVER open: the flyout shows, the keyboard stays
   *  where it is. A pointer at rest fires `pointerover` again whenever a menu is
   *  re-rendered under it, so a hover open that took focus stole the first row
   *  from a reader arriving by ArrowRight: Insert opened on Insert table… and
   *  then jumped into a submenu under the parked mouse, onto Blank page. */
  function setSubmenu(
    parent: string | null,
    open: boolean,
    { focusParent = false, focusInto = true }: { focusParent?: boolean; focusInto?: boolean } = {},
  ): boolean {
    if (!parent) return false;
    const band = view()?.bands.find((candidate) => candidate.submenu && candidate.nameKey === parent);
    if (!band) return false;
    const other = openFlyout();
    commit(() => setSurface(scope, SURFACE, { flyout: open ? parent : other === parent ? null : other }));
    if (other && other !== parent && open) {
      const otherFlyout = flyoutEl(other);
      if (otherFlyout) {
        otherFlyout.style.left = "";
        otherFlyout.style.top = "";
      }
    }
    const row = parentEl(parent);
    const flyout = flyoutEl(parent);
    if (!row || !flyout) return false;
    if (open) {
      placeFlyout(row, flyout);
      if (focusInto) {
        const first = band.rows.find((entry) => entry.kind !== "command" || !entry.disabled);
        if (first) rowEl(first.key)?.focus();
      }
    } else {
      flyout.style.left = "";
      flyout.style.top = "";
      if (focusParent) row.focus();
    }
    return true;
  }

  /** Puts an open flyout beside its parent row, in viewport coordinates.
   *
   *  The flyout is `position: fixed` because the popover scrolls and an overflow
   *  container clips on both axes — measured, 173px of a 180px flyout was simply
   *  not painted while `hidden` was correctly false. Fixed takes it out of that
   *  context, and the cost is that nothing positions it any more, so this does.
   *
   *  Flips to the parent's left when there is no room on the right, and clamps
   *  to the viewport bottom. On a phone the stylesheet puts it back in flow
   *  (`position: static`, the drill shape) and this clears its inline offsets so
   *  they cannot fight the media query.
   *
   *  O(1). */
  function placeFlyout(parent: HTMLElement, flyout: HTMLElement): void {
    if (getComputedStyle(flyout).position !== "fixed") {
      flyout.style.left = "";
      flyout.style.top = "";
      return;
    }
    const row = parent.getBoundingClientRect();
    const box = flyout.getBoundingClientRect();
    const gutter = 8;
    const right = row.right + box.width + gutter <= window.innerWidth;
    flyout.style.left = `${Math.max(gutter, right ? row.right : row.left - box.width)}px`;
    const top = Math.min(row.top - 6, window.innerHeight - box.height - gutter);
    flyout.style.top = `${Math.max(gutter, top)}px`;
  }

  /** The submenu parent whose flyout contains `row`, if any. */
  const parentOf = (row: Element | null): string | null => {
    for (const band of view()?.bands ?? []) {
      if (!band.submenu) continue;
      if (band.rows.some((entry) => rowEl(entry.key) === row)) return band.nameKey;
    }
    return null;
  };

  function position(trigger: HTMLElement): void {
    const rect = trigger.getBoundingClientRect();
    const viewportWidth = scope.html.clientWidth;
    const width = popover.offsetWidth;
    popover.style.left = `${Math.max(8, Math.min(rect.left, viewportWidth - width - 8))}px`;
    popover.style.top = `${rect.bottom + 4}px`;
  }

  function close({ restoreFocus = false }: { restoreFocus?: boolean } = {}): void {
    if (!isOpen()) return;
    commit(() => appMenuSlice.set(scope, { open: false }));
    for (const button of buttons) reflectControl(button, { expanded: false }, scope);
    const trigger = activeTrigger;
    activeMenu = null;
    activeTrigger = null;
    if (restoreFocus) trigger?.focus({ preventScroll: true });
  }

  function open(name: string | undefined, { focusFirst = true }: { focusFirst?: boolean } = {}): void {
    const trigger = buttons.find((button) => button.dataset.menu === name);
    if (!trigger || name === undefined) return;
    for (const button of buttons) {
      reflectControl(button, { expanded: button === trigger }, scope);
    }
    activeMenu = name;
    activeTrigger = trigger;
    renderCommandRows(SURFACE, sectionsFor(name), registry(), {
      itemClass: "app-menu-item",
      formatShortcut,
      onRun: (command) => {
        const from = activeTrigger;
        close();
        from?.focus({ preventScroll: true });
        command.run();
      },
    }, scope);
    commit(() => appMenuSlice.set(scope, { open: true, label: `${(trigger.textContent ?? "").trim()} menu` }));
    position(trigger);
    if (focusFirst) focusable()[0]?.focus({ preventScroll: true });
  }

  const adjacent = (trigger: HTMLButtonElement | null, direction: number): HTMLButtonElement => {
    const index = trigger ? buttons.indexOf(trigger) : -1;
    return buttons[(index + direction + buttons.length) % buttons.length];
  };

  for (const button of buttons) {
    button.addEventListener("click", () => {
      if (isOpen() && activeMenu === button.dataset.menu) close({ restoreFocus: true });
      else open(button.dataset.menu);
    });
    button.addEventListener("pointerenter", () => {
      if (isOpen() && activeMenu !== button.dataset.menu) {
        open(button.dataset.menu, { focusFirst: false });
      }
    });
    button.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open(button.dataset.menu);
      } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        const next = adjacent(button, event.key === "ArrowRight" ? 1 : -1);
        next.focus({ preventScroll: true });
        next.scrollIntoView({ inline: "nearest", block: "nearest" });
      } else if (event.key === "Escape") {
        close({ restoreFocus: true });
      }
    });
  }

  // Pointer: hovering a parent opens it, hovering a sibling row closes whatever
  // was open. That is how a menu behaves everywhere, and it costs no click.
  local.pointerover.set(SURFACE, (key, parent, inFlyout) => {
    if (parent) setSubmenu(key, true, { focusInto: false });
    else if (!inFlyout) {
      const other = openFlyout();
      if (other) setSubmenu(other, false);
    }
  });

  // A parent row is a destination, not a command: click and Enter OPEN it, and
  // never close it. Toggling here looked right and was wrong — a click is
  // preceded by `pointerover`, which has already opened the flyout, so a toggle
  // closed what the same gesture had just opened. Measured: aria-expanded went
  // false -> (true) -> false within one click, at every width. Closing is
  // Escape, Left, or moving to another row, which is how Word and Docs behave.
  //
  // This is also the ONLY path on a touch device, where there is no hover at
  // all, so it has to be the one that works without one.
  local.parentClick.set(SURFACE, (nameKey) => {
    setSubmenu(nameKey, true);
  });

  appMenuHooks(scope).keydown = (event) => {
    const items = focusable();
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      items[(index + direction + items.length) % items.length]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      items[event.key === "Home" ? 0 : items.length - 1]?.focus();
    } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      // The ARIA menubar rule, and the one every application follows: Right
      // opens the submenu the focus is ON, Left closes the submenu the focus is
      // IN. Only when neither applies does the arrow move to the next menu —
      // otherwise a submenu would be unreachable by keyboard, and leaving one
      // would jump the reader to a different menu entirely.
      const row = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const parentRow = row ? view()?.bands.find((band) => band.submenu && parentEl(band.nameKey) === row) : undefined;
      if (event.key === "ArrowRight" && parentRow) {
        setSubmenu(parentRow.nameKey, true);
        return;
      }
      if (event.key === "ArrowLeft") {
        const parent = parentOf(row);
        if (parent) {
          setSubmenu(parent, false, { focusParent: true });
          return;
        }
      }
      const next = adjacent(activeTrigger, event.key === "ArrowRight" ? 1 : -1);
      next.scrollIntoView({ inline: "nearest", block: "nearest" });
      open(next.dataset.menu);
    } else if (event.key === "Escape") {
      event.preventDefault();
      // Escape inside a flyout closes the flyout, not the menu — the reader is
      // one level in and expects to come back out, not to lose the menu.
      const parent = parentOf(document.activeElement);
      if (parent) {
        setSubmenu(parent, false, { focusParent: true });
        return;
      }
      close({ restoreFocus: true });
    } else if (event.key === "Tab") {
      close();
    }
  };

  document.addEventListener(
    "pointerdown",
    (event) => {
      const target = event.target instanceof Node ? event.target : null;
      if (isOpen() && !popover.contains(target) && !bar.contains(target)) close();
    },
    { signal },
  );
  window.addEventListener("resize", () => close(), { signal });

  return { open, close, isOpen, activeMenu: () => activeMenu };
}

/** What `#filePageDetail` shows while the pane is the document's information, Export or New: written by
 *  `renderFilePageInfo`, `renderExportPane` and `renderTemplatePane`, rendered by `FileDetail`. */
export type FileDetailContent =
  | { kind: "info"; title: string; sub: string; rows: [string, string][] }
  | { kind: "export"; title: string; sub: string; formats: { key: string; label: string; icon: string; disabled: boolean; title?: string; run: () => void }[] }
  | { kind: "templates"; title: string; sub: string; templates: { id: string; label: string; description: string; thumbnail: TemplateThumbnail | null; pick: () => void }[] };

export const fileDetailSlice = defineSlice("fileDetail", () => ({ content: null as FileDetailContent | null }));

/** Empties what `#filePageDetail` shows, before a borrowed panel is placed there. */
export function clearFileDetail(scope: DocsScope = currentScope()): void {
  fileDetailSlice.set(scope, { content: null });
}

/**
 * Fills the File page's content pane with the document's own information.
 *
 * ONLYOFFICE's File page is never empty: `FileMenu.js:390` opens it on the
 * Save-As pane when the document can be downloaded and on the Info pane
 * otherwise, and `FileMenu.js:414` builds that Info pane from the document.
 * We have no Save-As pane yet, so this is their fallback — and it is here
 * rather than left blank because three quarters of an empty window reads as a
 * broken page however good the reason for it.
 *
 * It takes the figures rather than computing them: the status bar already owns
 * that arithmetic, and a second count is a second answer to "how long is this
 * document". `info.format` is likewise the format CATALOGUE's label ("DOCX"),
 * not the internal uniform type identifier the document carries — the caller
 * resolves it through the same `formatInfo()` the save-format picker reads, so
 * the page and the picker cannot name one format two different ways.
 */
export interface FilePageInfo {
  name?: string;
  format?: string;
  rows?: [string, unknown][];
}

export function renderFilePageInfo(scope: DocsScope | null, info: FilePageInfo | null | undefined): void {
  if (!scope) return;
  if (!info) {
    fileDetailSlice.set(scope, { content: null });
    return;
  }
  const rows: [string, string][] = [];
  for (const [label, value] of info.rows ?? []) {
    if (value === undefined || value === null || value === "") continue;
    rows.push([label, String(value)]);
  }
  fileDetailSlice.set(scope, { content: { kind: "info", title: info.name || "Untitled document", sub: info.format || "", rows } });
}

/**
 * A category row on the File page's rail — one that SELECTS a pane instead of
 * running a command.
 *
 * ONLYOFFICE's File page is a rail plus a pane, and the rail carries both
 * kinds: `Save`/`Print` act, while `Save as`, `Info` and `Advanced Settings`
 * select what the pane shows (`FileMenu.js:390` even picks which one it opens
 * on). Ours had no pane, so six export formats sat in the rail as six rows
 * where theirs has one.
 */
/** Returned by `rowFor` for a command another row already speaks for: the
 *  export formats behind the one `Export` row. It is a sentinel rather than a
 *  boolean so "no replacement" and "already covered" cannot be confused. */
export const SKIP_ROW = Symbol("skip row");

export interface CategoryRowOptions {
  id: string;
  label: string;
  itemClass: string;
  selected?: boolean;
  onSelect: (id: string) => void;
  covers?: string[];
}

export function categoryRow({ id, label, itemClass, selected, onSelect, covers }: CategoryRowOptions): CategoryRowView {
  return {
    kind: "category",
    key: `pane:${id}`,
    id,
    label,
    itemClass,
    selected: !!selected,
    // The commands this row stands in for. The two File surfaces render the same
    // roster differently — a dropdown runs each command, the page opens a pane —
    // and this is what lets a parity test prove they still offer the same things.
    covers: covers?.length ? covers.join(" ") : undefined,
    select: () => onSelect(id),
  };
}

/**
 * The Export pane: one tile per format the engine can write.
 *
 * ONLYOFFICE's Save As pane is a grid of format tiles (`filemenu.less`
 * `.format-items`), and it is the pane their File page opens on whenever the
 * document can be downloaded. This is that, with our formats.
 */
export interface ExportFormat {
  id: string;
  label: string;
  icon?: string;
  enabled?: boolean | null;
  reason?: string;
}

export function renderExportPane<F extends ExportFormat>(scope: DocsScope, formats: readonly F[], onExport: (format: F) => void): void {
  fileDetailSlice.set(scope, {
    content: {
      kind: "export",
      title: "Export",
      sub: "Choose a format to save a copy as.",
      formats: formats.map((format, index) => ({
        key: `${index}:${format.id}`,
        label: format.label,
        // Icon plus name, which is what ONLYOFFICE's Save As tiles are. The
        // extension used to be a second text chip beside the name, so a PDF tile
        // read "PDF PDF" and every tile carried two labels for one format.
        icon: format.icon || "draft",
        disabled: format.enabled === false,
        title: format.reason || undefined,
        run: () => onExport(format),
      })),
    },
  });
}

/**
 * The New pane: one tile per starter document.
 *
 * ONLYOFFICE's Create New pane is a grid of document tiles with `Blank` first
 * (`FileMenuPanels.js:1318-1350`), so this is that grid — the same tiles the
 * Export pane uses, because they are the same thing: pick one, something
 * happens.
 */
/** Tile thumbnail width in CSS pixels. 132px against a 612pt page is a 0.216
 *  scale — close to the miniature Google Docs shows in its template gallery,
 *  and wide enough that a title reads as a title next to body text. */
const TEMPLATE_PREVIEW_WIDTH = 132;

/**
 * A miniature of the template's own first page: its real paragraphs at their
 * real point sizes on a real Letter sheet, scaled down as one block. Nothing
 * here is drawn by hand, so a template whose body changes previews differently
 * without anybody redrawing an icon.
 */
export interface TemplateThumbnailBlock {
  text: string;
  sizePt: number;
  beforePt: number;
  afterPt: number;
  bold?: boolean;
  italic?: boolean;
}

export interface TemplateThumbnail {
  widthPt: number;
  heightPt: number;
  marginPt: number;
  blocks: readonly TemplateThumbnailBlock[];
}

export interface FileTemplate {
  id: string;
  label: string;
  description?: string;
}

/** The miniature's geometry: the frame's size and the sheet's scale, for `TemplatePreview`. */
export function templatePreview(thumbnail: TemplateThumbnail, width: number = TEMPLATE_PREVIEW_WIDTH): { width: number; height: number; scale: number } {
  const scale = width / thumbnail.widthPt;
  return { width, height: Math.round(thumbnail.heightPt * scale), scale };
}

export function renderTemplatePane(
  scope: DocsScope,
  templates: readonly FileTemplate[] | null | undefined,
  onPick: (id: string) => void,
  thumbnailFor?: (id: string) => TemplateThumbnail | null | undefined,
): void {
  fileDetailSlice.set(scope, {
    content: {
      kind: "templates",
      title: "New document",
      sub: "Start from a blank page or a shape that is already laid out.",
      templates: (templates ?? []).map((template) => ({
        id: template.id,
        label: template.label,
        description: template.description ?? "",
        thumbnail: thumbnailFor?.(template.id) ?? null,
        pick: () => onPick(template.id),
      })),
    },
  });
}
