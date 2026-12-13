// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { DOCK_WIDTH, dockHooks, dockSide, dockSlice, dockWidthForKey, type DockSide } from "../src/dock_manager";
import { useT } from "../src/localize";
import { useScope, useSlice } from "../src/scope";

function DockResize({ panel }: { panel: HTMLElement }) {
  const { t } = useT();
  const scope = useScope();
  const side = dockSide(panel) as DockSide;
  const width = useSlice(dockSlice, (state) => state.widths[side]);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ id: number; x: number; width: number } | null>(null);
  const hooks = dockHooks(scope);
  // The label is set when the panel is first shown (chrome built at boot must
  // not call `t()` before the catalogue lands; SKILL §11), from the same
  // strings the add-in panel's splitter uses.
  const label = t("pluginPanel.resize.label");
  const title = t("pluginPanel.resize.title");
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    drag.current = { id: event.pointerId, x: event.clientX, width: dockSlice.get(scope).widths[side] };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDragging(true);
    event.currentTarget.focus({ preventScroll: true });
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const live = drag.current;
    if (!live || event.pointerId !== live.id) return;
    const travel = (event.clientX - live.x) / hooks.remPx();
    const outwardIsLeft = (side === "right") !== hooks.rtl();
    hooks.setWidth?.(side, live.width + (outwardIsLeft ? -travel : travel), false);
  };
  const end = (event: PointerEvent<HTMLDivElement>) => {
    const live = drag.current;
    if (!live || event.pointerId !== live.id) return;
    drag.current = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    setDragging(false);
    hooks.saveWidth?.(side, dockSlice.get(scope).widths[side]);
  };
  const onDoubleClick = () => {
    hooks.setWidth?.(side, DOCK_WIDTH.default, false);
    hooks.saveWidth?.(side, null);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = dockWidthForKey(event.key, { width: dockSlice.get(scope).widths[side], side, rtl: hooks.rtl(), shift: event.shiftKey });
    if (next === null) return;
    event.preventDefault();
    hooks.setWidth?.(side, next);
  };
  return (
    <div
      className={dragging ? "dock-resize dragging" : "dock-resize"}
      data-dock-side={side}
      role="separator"
      aria-orientation="vertical"
      tabIndex={0}
      aria-valuemin={DOCK_WIDTH.min}
      aria-valuemax={DOCK_WIDTH.max}
      aria-valuenow={width}
      aria-controls={panel.id || undefined}
      aria-label={label || undefined}
      title={title || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onDoubleClick={onDoubleClick}
      onKeyDown={onKeyDown}
    />
  );
}

/** The splitter on each docked side panel's inner edge (`dock_manager.ts`), one per panel `dockSlice` lists. */
export function DockHandles() {
  const handles = useSlice(dockSlice, (state) => state.handles);
  return <>{handles.map((panel, at) => createPortal(<DockResize panel={panel} />, panel, panel.id || `dock-${at}`))}</>;
}
