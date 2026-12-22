// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The menu rendering engine: the root context menu and its nested submenu
// flyouts, and their keyboard. Moved out of `main.js` unchanged (docs/177); it
// reaches the rest of the editor only through the context `ed`.
import { OBJECT_LABELS } from "./object_traversal";
import { formatShortcut } from "./keyboard";
import { clampContextMenuPosition, moveMenuIndex, normalizeMenuEntries } from "./context_menu";
// Own line (anti-conflict): the short-menu policy (docs/184 D-12).
import { CONTEXT_MENU_BUDGET, foldContextMenu, foldsForRowBudget, pruneContextMenu } from "./context_menu";
import { t } from "./i18n";
import { contextMenuHooks, contextMenuSlice, menuItemAt, type MenuLevelView } from "./menu_render";
import { createReflowChrome } from "./reflow_chrome";
import { createFoldChrome } from "./fold_chrome";
import { commit, elementOf, type DocsScope } from "./scope";
import type { WasmDocument } from "../pkg/misty_docs_wasm";

/** One row of an open menu level, as `normalizeMenuEntries` gives it. */
export type MenuRenderEntry = ReturnType<typeof normalizeMenuEntries>[number];

/** One command a menu is built from, as the context-menu policy takes it. */
export type MenuRenderCommand = Parameters<typeof pruneContextMenu>[0][number];

/** One open level of the menu: the root context menu, or a submenu flyout. */
export interface MenuRenderLevel {
  el: HTMLElement;
  entries: MenuRenderEntry[];
  index: number;
  parentButton: HTMLElement | null;
}

export interface MenuRenderPosition {
  node: string;
  offset: number;
}

/** A page record (`pages[]` in `main.ts`); this module only hands it back. */
export interface MenuRenderPage {
  readonly pageNumber: number;
  overlay?: HTMLElement | null;
}

/** What a menu is opened for: a right-click's context, an object's, or a ribbon dropdown's. */
export interface MenuRenderContext {
  surface?: string;
  commands?: MenuRenderCommand[];
  kind?: string;
  node?: string;
  anchored?: boolean;
  [key: string]: unknown;
}

export interface MenuRenderObjectSelection {
  node: string;
  ref: unknown;
  kind: string;
  mode: string;
  anchored: boolean;
  [key: string]: unknown;
}

export interface EditorMenuRenderEd {
  readonly scope: DocsScope;
  doc: WasmDocument | null;
  selection: { anchor: MenuRenderPosition; focus: MenuRenderPosition } | null;
  objectSelection: MenuRenderObjectSelection | null;
  pagesEl: HTMLElement;
  viewportEl: HTMLElement;
  pages: MenuRenderPage[];
  outlinePanel: HTMLElement;
  reviewSidebar: HTMLElement;
  readOnlyReason: unknown;
  readonly OBJECT_CAPABILITY_KEYS: readonly string[];
  tableRange: {
    clear(): void;
    containsClientPoint(clientX: number, clientY: number): boolean;
  };
  buildContextCommands(context: MenuRenderContext): MenuRenderCommand[];
  setStatus(text: string, kind?: string): void;
  scaleOf(page: MenuRenderPage): { rect: DOMRect; sx: number; sy: number };
  chromeShows(region: string): boolean;
  pageFromEvent(event: MouseEvent): MenuRenderPage | null;
  objectContextAtEvent(page: MenuRenderPage, event: MouseEvent): MenuRenderContext | null;
  selectObject(
    node: string | undefined,
    kind: string | undefined,
    anchor: MenuRenderPosition | null,
    anchored?: boolean,
    descriptor?: MenuRenderContext | null,
  ): void;
  anchorAt(page: MenuRenderPage, event: { clientX: number; clientY: number }): MenuRenderPosition | null;
  selectionContainsClientPoint(clientX: number, clientY: number): boolean;
  drawSelection(): void;
  contextAt(anchor: MenuRenderPosition, link: unknown): MenuRenderContext;
  linkAt(page: MenuRenderPage, event: { clientX: number; clientY: number }): unknown;
  eventTargetsEditor(event: Event): boolean;
  clientPointEvent(clientX: number, clientY: number): { clientX: number; clientY: number };
  renderAll(): Promise<unknown>;
  toggleOutline(): void;
  scheduleChromeRefresh(parts: { stats?: boolean; outline?: boolean }): void;
}

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createMenuRender(ed: EditorMenuRenderEd) {
  const scope = ed.scope;
  const levels = () => contextMenuSlice.get(scope).levels;
  const keyboardLevel = () => contextMenuSlice.get(scope).keyboardLevel;
  const levelElement = (depth: number) => elementOf(scope, `contextMenu:${depth}`);
  let contextMenuReturnFocus: HTMLElement | null = null;
  let rootPosition: { left: number | null; top: number | null } = { left: null, top: null };

  function setLevels(next: readonly MenuLevelView[], keyboard: number = keyboardLevel()) {
    commit(() => contextMenuSlice.set(scope, { levels: next, keyboardLevel: keyboard }));
  }

  function setLevel(depth: number, patch: Partial<MenuLevelView>) {
    setLevels(levels().map((level, at) => (at === depth ? { ...level, ...patch } : level)));
  }

  function rowAt(depth: number, index: number): HTMLButtonElement | null {
    const el = levelElement(depth);
    return el ? menuItemAt({ el, index }, index) : null;
  }

  function focusMenuIndex(depth: number, index: number, focus = true) {
    const level = levels()[depth];
    if (!level) return;
    if (level.index !== index) setLevel(depth, { index });
    if (focus) {
      const item = rowAt(depth, index);
      item?.focus({ preventScroll: true });
      item?.scrollIntoView({ block: "nearest" });
    }
  }

  // ---- Menu rendering engine (root context menu + nested submenu flyouts) -----
  function activeMenuLevel() {
    return levels()[keyboardLevel()] ?? null;
  }

  // Removes every open level deeper than `depth`, releasing submenu DOM nodes and
  // resetting the parent's expanded state.
  function closeMenuLevelsAbove(depth: number) {
    const current = levels();
    const next = current.length > depth + 1 ? current.slice(0, depth + 1) : current;
    let keyboard = keyboardLevel();
    if (keyboard > next.length - 1) {
      keyboard = Math.max(0, next.length - 1);
    }
    if (next !== current || keyboard !== keyboardLevel()) setLevels(next, keyboard);
  }

  // The row renderer lives in menu_render.mjs and owns no state; these hooks are
  // the only way it reaches the open level stack.
  const MENU_ROW_HOOKS = {
    shortcutText: formatShortcut,
    onHover(depth: number, index: number, button: HTMLElement, entry: MenuRenderEntry, hasSub: boolean) {
      const level = levels()[depth];
      if (!level) return;
      if (keyboardLevel() !== depth) setLevels(levels(), depth);
      focusMenuIndex(depth, index, false);
      if (hasSub) openSubmenu(depth, button, entry);
      else closeMenuLevelsAbove(depth);
    },
    onActivate(depth: number, button: HTMLElement, entry: MenuRenderEntry, hasSub: boolean) {
      if (hasSub) openSubmenu(depth, button, entry, true);
      else runMenuEntry(entry);
    },
  };
  contextMenuHooks(scope).hooks = MENU_ROW_HOOKS;

  // Opens (or re-focuses) the flyout for a submenu-parent button. Prefers opening
  // to the right of the parent and flips left near the viewport edge.
  function openSubmenu(parentDepth: number, button: HTMLElement, entry: MenuRenderEntry, viaKeyboard = false) {
    const depth = parentDepth + 1;
    const parentIndex = Number(button.dataset.menuIndex);
    const existing = levels()[depth];
    if (existing && existing.parentIndex === parentIndex) {
      if (viaKeyboard) {
        setLevels(levels(), depth);
        focusMenuIndex(depth, moveMenuIndex(existing.entries, -1, 1));
      }
      return;
    }
    closeMenuLevelsAbove(parentDepth);
    const entries = normalizeMenuEntries(entry.submenu ?? []);
    setLevels([...levels(), { entries, index: -1, label: entry.label ?? "", parentIndex, left: null, top: null }]);
    const el = levelElement(depth);
    if (!el) return;
    const rect = button.getBoundingClientRect();
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    let left = rect.right - 4;
    if (left + width > window.innerWidth - 8) left = rect.left - width + 4;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    let top = Math.max(8, Math.min(rect.top - 5, window.innerHeight - height - 8));
    setLevel(depth, { left, top });
    if (viaKeyboard) {
      setLevels(levels(), depth);
      focusMenuIndex(depth, moveMenuIndex(entries, -1, 1));
    }
  }

  function stepToParentLevel() {
    const parentDepth = keyboardLevel() - 1;
    const parent = levels()[parentDepth];
    closeMenuLevelsAbove(parentDepth);
    setLevels(levels(), parentDepth);
    if (parent) {
      focusMenuIndex(
        parentDepth,
        parent.index >= 0 ? parent.index : moveMenuIndex(parent.entries, -1, 1),
      );
    }
  }

  function hideContextMenu({ restoreFocus = false }: { restoreFocus?: boolean } = {}) {
    if (levels().length === 0) return;
    setLevels([], 0);
    if (restoreFocus) {
      const target = contextMenuReturnFocus?.isConnected ? contextMenuReturnFocus : ed.pagesEl;
      target.focus({ preventScroll: true });
    }
    contextMenuReturnFocus = null;
  }

  function runMenuEntry(entry: MenuRenderEntry | undefined) {
    if (!entry || entry.separator || entry.enabled === false || entry.submenu) return;
    hideContextMenu({ restoreFocus: true });
    entry.run?.();
  }

  function showContextMenu(clientX: number, clientY: number, context: MenuRenderContext) {
    hideContextMenu();
    contextMenuReturnFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : ed.pagesEl;
    // The short-menu policy (`context_menu.mjs`, docs/184 D-12): no history rows,
    // no refused top-level rows (one shared reason becomes a note), and the
    // row and pixel budget, at this one choke point so no RIGHT-CLICK builder
    // can opt out. A ribbon button's dropdown (the Chart tab's Type and
    // Elements, Insert ▸ Chart) renders through this same engine but is not a
    // right-click menu: it is the full command list the button names, as Word's
    // Change Chart Type is, so a refused row stays greyed with its reason and
    // nothing folds into "More" (that hid the combo presets, HF-424).
    const ribbon = context.surface === "ribbon";
    const commands = (ribbon
      ? (context.commands ?? []).filter((command) => command && command.visible !== false)
      : pruneContextMenu(context.commands ?? ed.buildContextCommands(context))
    ).filter((command): command is NonNullable<typeof command> => Boolean(command));
    if (commands.every((command) => command.note)) {
      contextMenuReturnFocus = null;
      if (context.surface === "object") {
        const label = ((OBJECT_LABELS as Record<string, string | undefined>)[String(context.kind)] ?? "Object").toLowerCase();
        ed.setStatus(commands[0]?.label ?? `No editable properties are available for this nested ${label} yet`);
      }
      return false;
    }
    const moreLabel = t("context.more");
    let folds = ribbon ? 0 : foldsForRowBudget(commands);
    let entries = normalizeMenuEntries(foldContextMenu(commands, folds, moreLabel));
    setLevels([{ entries, index: -1, label: "Editor commands", parentIndex: -1, ...rootPosition }], 0);
    const root = levelElement(0);
    if (!root) return false;
    // The pixel half of the budget needs the rendered menu: fold one more
    // trailing group while it is still taller than the ceiling.
    while (!ribbon && root.offsetHeight > CONTEXT_MENU_BUDGET.heightPx && folds < commands.length) {
      folds += 1;
      const next = normalizeMenuEntries(foldContextMenu(commands, folds, moreLabel));
      if (next.length >= entries.length) break;
      entries = next;
      setLevel(0, { entries });
    }
    const position = clampContextMenuPosition(
      clientX,
      clientY,
      root.offsetWidth,
      root.offsetHeight,
      window.innerWidth,
      window.innerHeight,
    );
    rootPosition = { left: position.left, top: position.top };
    setLevel(0, rootPosition);
    focusMenuIndex(0, moveMenuIndex(entries, -1, 1));
    return true;
  }

  function keyboardContextMenuPoint() {
    if (!ed.selection || !ed.doc) return null;
    const flat = ed.doc.caretRect(ed.selection.focus.node, ed.selection.focus.offset);
    if (flat.length < 5) return null;
    const [pageNumber, x, y, width, height] = flat;
    const page = ed.pages[pageNumber - 1];
    if (!page) return null;
    const { rect, sx, sy } = ed.scaleOf(page);
    return {
      x: rect.left + (x + width) * sx,
      y: rect.top + (y + height) * sy,
      page,
    };
  }

  ed.pagesEl.addEventListener("contextmenu", (event) => {
    // No menu region, no menu — and no `preventDefault` either, so a container that
    // is a picture gives the visitor the browser's own menu instead of nothing.
    if (!ed.chromeShows("context")) return;
    const page = ed.pageFromEvent(event);
    if (!page || !ed.doc) return;
    // Object hit-test takes precedence (docs/85 §3.1): right-clicking a drawing /
    // image / text box selects it as a unit and shows its OBJECT menu, not the
    // paragraph-text menu.
    // …and only where this container selects objects: without the `objects` region
    // a right-click on an image is a right-click on the TEXT under it, not a
    // gateway to alt text, crop and properties (what the owner saw in read-only).
    const objectContext = ed.chromeShows("objects") ? ed.objectContextAtEvent(page, event) : null;
    if (objectContext) {
      event.preventDefault();
      ed.selectObject(
        objectContext.node,
        objectContext.kind,
        ed.anchorAt(page, event) || ed.selection?.focus || null,
        objectContext.anchored,
        objectContext,
      );
      showContextMenu(event.clientX, event.clientY, objectContext);
      return;
    }
    const anchor = ed.anchorAt(page, event);
    if (!anchor) return;
    event.preventDefault();
    const preserveSelection = ed.selectionContainsClientPoint(
      event.clientX,
      event.clientY,
    ) || ed.tableRange.containsClientPoint(event.clientX, event.clientY);
    if (!preserveSelection) {
      ed.selection = { anchor, focus: anchor };
      ed.tableRange.clear();
      ed.drawSelection();
    }
    showContextMenu(
      event.clientX,
      event.clientY,
      ed.contextAt(anchor, ed.linkAt(page, event)),
    );
  });

  document.addEventListener(
    "pointerdown",
    (event) => {
      if (levels().length === 0) return;
      if (levels().some((_, depth) => levelElement(depth)?.contains(event.target as Node | null))) return;
      hideContextMenu();
    },
    { signal: scope.signal },
  );
  document.addEventListener(
    "keydown",
    (event) => {
      if (levels().length > 0) {
        const level = activeMenuLevel();
        if (!level) return;
        const depth = keyboardLevel();
        const entry = level.entries[level.index];
        if (event.key === "Escape") {
          event.preventDefault();
          if (depth > 0) stepToParentLevel();
          else hideContextMenu({ restoreFocus: true });
        } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          closeMenuLevelsAbove(depth);
          focusMenuIndex(
            depth,
            moveMenuIndex(level.entries, level.index, event.key === "ArrowDown" ? 1 : -1),
          );
        } else if (event.key === "Home" || event.key === "End") {
          event.preventDefault();
          closeMenuLevelsAbove(depth);
          focusMenuIndex(
            depth,
            moveMenuIndex(level.entries, level.index, event.key === "Home" ? "first" : "last"),
          );
        } else if (event.key === "ArrowRight") {
          if (entry && entry.submenu && entry.enabled !== false) {
            event.preventDefault();
            const button = rowAt(depth, level.index);
            if (button) openSubmenu(depth, button, entry, true);
          }
        } else if (event.key === "ArrowLeft") {
          if (depth > 0) {
            event.preventDefault();
            stepToParentLevel();
          }
        } else if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (entry && entry.submenu) {
            const button = rowAt(depth, level.index);
            if (button) openSubmenu(depth, button, entry, true);
          } else {
            runMenuEntry(entry);
          }
        }
        return;
      }
      if (
        ed.doc &&
        ed.eventTargetsEditor(event) &&
        ((event.shiftKey && event.key === "F10") || event.key === "ContextMenu")
      ) {
        // A selected object opens its OBJECT menu, anchored to the object's top-left
        // (matching how the object context bar is positioned).
        if (ed.objectSelection && ed.objectSelection.mode === "selected") {
          const objectSelection = ed.objectSelection;
          const rect = ed.doc.objectRect(objectSelection.node); // [page, x, y, w, h]
          const page = rect.length >= 5 ? ed.pages[rect[0] - 1] : null;
          if (!page) return;
          event.preventDefault();
          const { rect: pageRect, sx, sy } = ed.scaleOf(page);
          showContextMenu(pageRect.left + rect[1] * sx, pageRect.top + rect[2] * sy, {
            surface: "object",
            node: objectSelection.node,
            ref: objectSelection.ref,
            kind: objectSelection.kind,
            anchored: objectSelection.anchored,
            ...Object.fromEntries(
              ed.OBJECT_CAPABILITY_KEYS.map((key) => [key, objectSelection[key] === true]),
            ),
          });
          return;
        }
        if (!ed.selection) return;
        const point = keyboardContextMenuPoint();
        if (!point) return;
        event.preventDefault();
        const anchor = ed.selection.focus;
        const link = ed.linkAt(
          point.page,
          ed.clientPointEvent(point.x, Math.max(point.y - 1, 0)),
        );
        showContextMenu(point.x, point.y, ed.contextAt(anchor, link));
      }
    },
    { signal: scope.signal },
  );
  ed.viewportEl.addEventListener("scroll", () => hideContextMenu(), { passive: true });
  window.addEventListener("resize", () => hideContextMenu(), { signal: scope.signal });

  // The engine seam for reflow is one setter; everything the shell owes it, and
  // why each number is that number, is `reflow_chrome.mjs` (`docs/151` §6).
  // `openOutline` is a request the view makes and this file arbitrates.
  const reflowView = createReflowChrome({
    button: elementOf(scope, "viewReflowBtn"),
    viewport: ed.viewportEl,
    getDoc: () => ed.doc,
    unavailableReason: () => String(ed.readOnlyReason ?? ""),
    onChanged: () => ed.renderAll(), redraw: () => ed.drawSelection(),
    openOutline: () => void (ed.outlinePanel.hidden && ed.reviewSidebar.hidden && ed.toggleOutline()),
    setStatus: ed.setStatus,
  });

  // Folding (ADR-049): the engine calls, the command rows and the margin chevron
  // are `fold_chrome.mjs`; the decisions are `fold_view.mjs`. `getPages`/`scaleOf`
  // are the pair the ruler and touch selection already take, for the same reason.
  const foldView = createFoldChrome({
    getDoc: () => ed.doc,
    caretNode: () => ed.selection?.focus?.node ?? "",
    getPages: () => ed.pages,
    outlineOpen: () => !ed.outlinePanel.hidden,
    surfaceSlackPx: reflowView.surfaceSlackPx,
    scaleOf: (page) => ed.scaleOf(page as MenuRenderPage),
    onChanged: () => ed.renderAll().then(() => ed.scheduleChromeRefresh({ stats: true, outline: true })),
    setStatus: ed.setStatus,
  });

  return { foldView, reflowView, showContextMenu };
}
