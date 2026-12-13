// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The Symbol and Emoji pickers.
//
// One builder for both: they are the same dialog — a tab strip, a searchable
// grid of glyphs, and an insert — differing only in which set they show and
// whether the tabs read as glyphs or as names. Two copies of this drifted once
// already (`docs/104` HF-045), which is why it is one function.
//
// It takes its three collaborators as arguments rather than reaching for them:
// what to do with a chosen glyph, whether editing is currently refused, and
// where focus goes afterwards. That is what lets the grid's filtering and
// keyboard model be tested without an engine behind it.
//
// A group or an item may carry a catalogue key (`nameKey`, `k`) for its name,
// and an item a `d`, the glyph its cell SHOWS when the character itself is
// invisible (a no-break space). Keys are resolved when the picker opens, never
// at boot, because the catalogue lands later.
import { t } from "./i18n";
import { commit, currentScope, defineLocal, defineSlice, elementOf } from "./scope";
import { reflectControl } from "./control_state";
import type { GlyphGroup, GlyphItem } from "./glyph_sets";

export const groupName = (group: GlyphGroup): string => (group.nameKey ? t(group.nameKey) : group.name);
export const itemName = (item: GlyphItem): string => (item.k ? t(item.k) : item.n);

export interface GlyphPickerOptions {
  dialogId: string;
  gridId: string;
  tabsId: string;
  searchId: string;
  emptyId: string;
  closeId: string;
  doneId: string;
  groups: GlyphGroup[];
  tabsAreEmoji: boolean;
  insertGlyph: (glyph: string) => void;
  blockedInViewing: () => boolean;
  returnFocusToEditor: () => void;
  isDocumentOpen: () => boolean;
  triggerId: string;
}

/** What one picker shows (`ui/GlyphPicker.tsx`), by its dialog's id: whether it is open, its tabs (`groups`, and
 *  whether they read as glyphs), the active tab and what is typed in its search. */
export interface GlyphPickerView {
  shown: boolean;
  groups: readonly GlyphGroup[];
  tabsAreEmoji: boolean;
  activeGroup: number;
  query: string;
}

export const glyphPickerSlice = defineSlice("glyphPicker", () => ({
  pickers: {} as Readonly<Record<string, GlyphPickerView>>,
}));

/** What a picker's controls do, by its dialog's id, for the component that renders them. */
export interface GlyphPickerHooks {
  selectTab(index: number): void;
  search(query: string): void;
  insert(glyph: string): void;
  close(): void;
}

export const glyphPickerHooks = defineLocal("glyphPicker", () => new Map<string, GlyphPickerHooks>());

/** The glyphs a picker's grid shows: the active tab's, or, with a query, every
 *  tab's that match it. */
export function glyphItems(view: GlyphPickerView): readonly GlyphItem[] {
  const query = view.query.trim().toLowerCase();
  if (query) {
    return view.groups
      .flatMap((group) => group.items)
      .filter(
        (item) =>
          itemName(item).toLowerCase().includes(query) || item.n.toLowerCase().includes(query) || item.c === query,
      );
  }
  return view.groups[view.activeGroup]?.items ?? [];
}

export function createGlyphPicker({
  dialogId,
  searchId,
  groups,
  tabsAreEmoji,
  insertGlyph,
  blockedInViewing,
  returnFocusToEditor,
  isDocumentOpen,
  triggerId,
}: GlyphPickerOptions): { open: () => void } {
  const scope = currentScope();

  let returnFocus: HTMLElement | null = null;

  function view(): GlyphPickerView {
    return glyphPickerSlice.get(scope).pickers[dialogId]!;
  }

  function write(id: string, patch: Partial<GlyphPickerView>) {
    glyphPickerSlice.set(scope, (state) => {
      const current = state.pickers[id];
      if (!current) return {};
      return { pickers: { ...state.pickers, [id]: { ...current, ...patch } } };
    });
  }

  // One tab button per category. Emoji tabs show the category's glyph; symbol
  // tabs show the category name (which fits the narrower label).
  glyphPickerSlice.set(scope, (state) => ({
    pickers: { ...state.pickers, [dialogId]: { shown: false, groups, tabsAreEmoji, activeGroup: 0, query: "" } },
  }));

  function selectGroup(index: number) {
    write(dialogId, { activeGroup: index });
  }

  function close() {
    if (!view().shown) return;
    write(dialogId, { shown: false });
    reflectControl(elementOf(scope, triggerId), { expanded: false }, scope);
    const to = returnFocus;
    returnFocus = null;
    if (to && typeof to.focus === "function" && document.contains(to))
      to.focus({ preventScroll: true });
    else returnFocusToEditor();
  }

  glyphPickerHooks(scope).set(dialogId, {
    selectTab: (index) => {
      write(dialogId, { query: "" });
      selectGroup(index);
    },
    // A query flattens all categories into a filtered result set and clears the
    // active tab highlight; clearing it restores the current category.
    search: (query) => write(dialogId, { query }),
    insert: (glyph) => insertGlyph(glyph),
    close,
  });

  function open() {
    // An open document is the only precondition — Word's Insert ▸ Symbol and
    // Docs' Insert ▸ Special characters are never gated on a prior click.
    if (!isDocumentOpen()) return;
    // Viewing is read-only; fail closed before opening (mirrors the link dialog)
    // so the picker never opens onto a dead insert. Suggesting is allowed — the
    // insert routes through the tracked suggestion path.
    if (blockedInViewing()) return;
    returnFocus = document.activeElement as HTMLElement | null;
    commit(() => {
      // Keep insert tools mutually exclusive in the document-side column. A
      // second picker must replace the first, never stack over the canvas or
      // recreate the old modal-overlay experience.
      const siblingId = tabsAreEmoji ? "symbolDialog" : "emojiDialog";
      if (glyphPickerSlice.get(scope).pickers[siblingId]?.shown) write(siblingId, { shown: false });
      write(dialogId, { query: "", activeGroup: 0, shown: true });
    });
    reflectControl(elementOf(scope, triggerId), { expanded: true }, scope);
    queueMicrotask(() => elementOf(scope, searchId)?.focus());
  }

  return { open };
}
