// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Insert > Shapes gallery, and the line and paragraph spacing menu. Moved out
// of `main.js` unchanged (docs/177); it reaches the rest of the editor only
// through the context `ed`.
import { createSpacingMenu } from "./spacing_menu";
import { wireListGallery } from "./list_gallery_wiring";
import { galleryRowStarts, nextGalleryIndex } from "./shape_gallery";
import { SHAPE_PRESETS } from "./shape_catalogue";
import { t } from "./i18n";
import { definePopover, onButton, openPopover, closePopover, popoverIsOpen, registerPopover } from "./popover_manager";
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { currentScope, defineLocal, elementOf, type DocsScope } from "./scope";

export interface EditorShapeGalleryEd {
  doc: WasmDocument | null;
  selection: { anchor: { node: string; offset: number }; focus: { node: string; offset: number } } | null;
  insertShapeBtn: HTMLElement;
  bulletListMenuBtn: HTMLElement;
  numberedListMenuBtn: HTMLElement;
  bulletGalleryMenu: HTMLElement;
  numberGalleryMenu: HTMLElement;
  shapeDrawMode: { arm(token: string): void };
  focusEditorSurface(): void;
  reflectListGallery(menu: HTMLElement): void;
  runNodeEdit(edit: () => EditResult): unknown;
  ensureGlyphCoverage(label: string): Promise<unknown>;
  runToolbarEdit: Parameters<typeof createSpacingMenu>[0]["runToolbarEdit"];
}

/** How many columns each category grid of the Shapes gallery lays out. */
export const SHAPE_GALLERY_COLUMNS = 6;

/** The ref name of the gallery's cell at `index`, in keyboard order. */
export function shapeGalleryCellRef(index: number): string {
  return `shapeGalleryCell:${index}`;
}

/** The Shapes gallery's own handlers, for its component: a cell picked, and the arrow keys. */
export const shapeGalleryLocal = defineLocal("shapeGallery", () => ({
  pick: null as ((token: string) => void) | null,
  keydown: null as ((event: KeyboardEvent) => void) | null,
}));

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createShapeGallery(ed: EditorShapeGalleryEd) {
  // --- Insert ▸ Shapes gallery -------------------------------------------------
  const scope: DocsScope = currentScope();
  const gallery = shapeGalleryLocal(scope);

  /** The gallery cells, in keyboard order, and where each visual row starts —
   *  rebuilt on every open because the catalogue is fixed but the DOM is not. */
  const shapeGalleryCells = (): HTMLElement[] =>
    SHAPE_PRESETS.map((_, index) => elementOf(scope, shapeGalleryCellRef(index))).filter((cell): cell is HTMLElement => !!cell);

  /** Renders Word's grouped shape gallery: every preset the engine models, under
   *  the headings Word files them under. `shape_gallery.mjs` owns the DOM. */
  gallery.pick = (token: string) => {
    closePopover(shapeGalleryPopover);
    // Word ARMS the pointer here rather than inserting: the next gesture on
    // the page decides where the shape goes and how big it is. A click
    // without a drag still places the default size, so the gallery works for
    // someone who has never been told about the drag.
    ed.shapeDrawMode.arm(token);
    ed.focusEditorSurface();
  };

  const shapeGalleryPopover = definePopover("shapeGallery", () => {}, {}, scope);
  scope.elements.set("popover:shapeGallery:button", ed.insertShapeBtn);
  onButton(ed.insertShapeBtn, (event) => {
    if (popoverIsOpen(shapeGalleryPopover)) closePopover(shapeGalleryPopover);
    else openPopover(shapeGalleryPopover, { keyboard: event.detail === 0 });
  });

  /** Opens the gallery, wherever the command came from (ribbon button or palette). */
  function openShapeGallery() {
    if (!ed.doc) return;
    if (!popoverIsOpen(shapeGalleryPopover)) openPopover(shapeGalleryPopover);
    queueMicrotask(() => shapeGalleryCells()[0]?.focus());
  }

  // Arrow keys walk the grid, which is what makes 22 icon cells operable without a
  // pointer. The rule is `nextGalleryIndex`; this is the focus half.
  gallery.keydown = (event: KeyboardEvent) => {
    const cells = shapeGalleryCells();
    const index = cells.indexOf(document.activeElement as HTMLElement);
    const next = nextGalleryIndex(
      event.key,
      index,
      galleryRowStarts(SHAPE_GALLERY_COLUMNS),
      cells.length,
    );
    if (next < 0) return;
    event.preventDefault();
    cells[next]?.focus();
  };

  const bulletGalleryPopover = registerPopover(ed.bulletListMenuBtn, ed.bulletGalleryMenu, () =>
    ed.reflectListGallery(ed.bulletGalleryMenu),
  );
  const numberGalleryPopover = registerPopover(ed.numberedListMenuBtn, ed.numberGalleryMenu, () =>
    ed.reflectListGallery(ed.numberGalleryMenu),
  );
  /** Applies a list-marker spec ("bullet:•", "numbered:decimal", …) to the caret's
   *  list. Shared by the gallery cells and by the `paragraph.listFormat.*`
   *  commands, which are generated from the very same cells. */
  function applyListFormatCommand(spec: string) {
    if (!ed.selection || !ed.doc) return;
    const applied = ed.runNodeEdit(() => ed.doc!.setListFormat(ed.selection!.focus.node, spec));
    // A newly chosen bullet glyph may need its covering symbol font fetched
    // (once) so it renders instead of a .notdef box, then re-render.
    if (applied && spec.startsWith("bullet:")) void ed.ensureGlyphCoverage("list marker");
  }
  for (const [menu, popover] of [[ed.bulletGalleryMenu, bulletGalleryPopover], [ed.numberGalleryMenu, numberGalleryPopover]] as const) {
    wireListGallery(menu, popover, { canApply: () => !!ed.selection && !!ed.doc, closePopover, apply: applyListFormatCommand });
  }

  // -- Line & paragraph spacing --------------------------------------------------
  // Wiring lives in `spacing_menu.mjs`; the competitive reference and the reason
  // an inherited line spacing reads back as "from the style" are recorded there.
  const spacingMenuControl = createSpacingMenu({
    doc: () => ed.doc,
    focusNode: () => ed.selection?.focus?.node ?? null,
    runToolbarEdit: ed.runToolbarEdit,
    registerPopover,
    onButton,
    t,
  });

  return { applyListFormatCommand, openShapeGallery, spacingMenuControl };
}
