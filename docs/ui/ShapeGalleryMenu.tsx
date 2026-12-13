// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { createElement, type CSSProperties } from "react";
import { SHAPE_GALLERY_COLUMNS, shapeGalleryCellRef, shapeGalleryLocal } from "../src/editor_shape_gallery";
import { useT } from "../src/localize";
import { usePopoverMenu } from "../src/popover_manager";
import { SHAPE_GROUPS, shapePreviewShape, type ShapePreset } from "../src/shape_catalogue";
import { useElementRef, useScope } from "../src/scope";

/** One preset's preview, as a real SVG node built from the catalogue outline. */
function ShapePreview({ shape }: { shape: ShapePreset }) {
  const spec = shapePreviewShape(shape.outline, 20);
  return (
    <svg viewBox="0 0 20 20" className="shape-cell-preview" aria-hidden="true" focusable="false">
      {createElement(spec.tag, spec.attrs)}
    </svg>
  );
}

function ShapeCell({ shape, index }: { shape: ShapePreset; index: number }) {
  const { t } = useT();
  const scope = useScope();
  const ref = useElementRef<HTMLButtonElement>(shapeGalleryCellRef(index));
  // Word shows the name as a tooltip on a picture-only cell. A tooltip is
  // not an accessible name, so the cell carries both — and the name is
  // localised, which is why it is a key rather than the OOXML token.
  const label = t(shape.key);
  return (
    <button ref={ref} type="button" className="shape-cell" role="menuitem" data-shape-geometry={shape.token} title={label} aria-label={label} onClick={() => shapeGalleryLocal(scope).pick?.(shape.token)}>
      <ShapePreview shape={shape} />
    </button>
  );
}

/** `editor.html` line 2790: Insert ▸ Shapes, Word's grouped gallery of every preset (`editor_shape_gallery.ts`). */
export function ShapeGalleryMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("shapeGallery");
  let flat = 0;
  return (
    <div
      id="shapeGalleryMenu"
      className="context-menu"
      role="menu"
      aria-label={t("ui.shapes.label")}
      style={{ "--shape-gallery-columns": String(SHAPE_GALLERY_COLUMNS) } as CSSProperties}
      onKeyDown={(event) => shapeGalleryLocal(scope).keydown?.(event.nativeEvent)}
      {...menu}
    >
      {SHAPE_GROUPS.map((group) => {
        const first = flat;
        flat += group.shapes.length;
        return [
          <div key={`${group.id}:heading`} className="menu-heading shape-group-heading" id={`shapeGroup-${group.id}`}>
            {t(group.key)}
          </div>,
          <div key={`${group.id}:grid`} className="shape-grid" role="group" aria-labelledby={`shapeGroup-${group.id}`}>
            {group.shapes.map((shape, at) => (
              <ShapeCell key={shape.token} shape={shape} index={first + at} />
            ))}
          </div>,
        ];
      })}
    </div>
  );
}
