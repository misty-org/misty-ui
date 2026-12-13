// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { createPortal } from "react-dom";
import { objectRotateSlice } from "../src/object_rotate_drag";
import { editPointsHandlers, editPointsSlice, type EditPointGripView } from "../src/shape_edit_points";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** The rotation drag's live preview (`object_rotate_drag.ts`), over the page overlay the drag started on. */
function ObjectRotatePreview() {
  const overlay = useSlice(objectRotateSlice, (state) => state.overlay);
  const box = useSlice(objectRotateSlice, (state) => state.box);
  const degrees = useSlice(objectRotateSlice, (state) => state.degrees);
  const readout = useSlice(objectRotateSlice, (state) => state.readout);
  if (!overlay) return null;
  return createPortal(
    <div
      className="object-rotate-preview"
      style={{ left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, transform: `rotate(${degrees}deg)` }}
    >
      <span className="object-rotate-readout" aria-hidden="true">
        {readout}
      </span>
    </div>,
    overlay,
  );
}

/** One vertex grip. Its press is a native listener on the grip itself, so it is stopped before the page's own
 *  `pointerdown` under it hit-tests the press, as a listener at React's root would be too late to. */
function EditPointGrip({ grip }: { grip: EditPointGripView }) {
  const scope = useScope();
  const { path, command } = grip;
  const ref = useCallback(
    (element: HTMLDivElement | null) => {
      if (!element) return;
      const press = (event: PointerEvent) => editPointsHandlers(scope).grip?.(event, { path, command });
      element.addEventListener("pointerdown", press);
      return () => element.removeEventListener("pointerdown", press);
    },
    [scope, path, command],
  );
  return <div ref={ref} className="shape-points-handle" style={{ left: `${grip.left}px`, top: `${grip.top}px` }} />;
}

/** Edit Points (`shape_edit_points.ts`): the shape's outline and its vertex grips, on the page's sheet. */
function EditPointsLayer() {
  const wrap = useSlice(editPointsSlice, (state) => state.wrap);
  const outline = useSlice(editPointsSlice, (state) => state.outline);
  const grips = useSlice(editPointsSlice, (state) => state.grips);
  const layer = useElementRef<HTMLDivElement>("shapePointsLayer");
  if (!wrap) return null;
  return createPortal(
    <div ref={layer} className="shape-points-layer">
      <svg className="shape-points-outline" aria-hidden="true">
        <path d={outline} />
      </svg>
      {grips.map((grip) => (
        <EditPointGrip key={`${grip.path}:${grip.command}`} grip={grip} />
      ))}
    </div>,
    wrap,
  );
}

/** What a selected object's gestures draw on its page while they last. */
export function ObjectOverlayChrome() {
  return (
    <>
      <ObjectRotatePreview />
      <EditPointsLayer />
    </>
  );
}
