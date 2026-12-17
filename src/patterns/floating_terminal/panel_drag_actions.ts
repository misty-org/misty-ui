// Adapted from Orca's floating-terminal-panel-drag-actions.ts. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import type { MouseEvent, PointerEvent } from "react";
import type { RefObject } from "react";
import type { FloatingTerminalPanelBounds } from "./panel_bounds";

export interface FloatingTerminalDrag {
  pointerId: number;
  startX: number;
  startY: number;
  bounds: FloatingTerminalPanelBounds;
  moved: boolean;
}
type FloatingTerminalPanelDragActionsInput = {
  maximized: boolean;
  dragRef: RefObject<FloatingTerminalDrag | null>;
  bounds: FloatingTerminalPanelBounds;
  focusPanelForShortcuts(): void;
  previewUserBounds(bounds: FloatingTerminalPanelBounds): void;
  commitUserBounds(): void;
  toggleMaximized(): void;
};

const FLOATING_TERMINAL_DRAG_SURFACE =
  "[data-tab-group-strip-id],[data-floating-terminal-drag-handle]";
const FLOATING_TERMINAL_NO_DRAG_SELECTOR =
  'button,input,textarea,select,[role="menu"],[role="menuitem"],[data-tab-id],[data-client-hosted-browser-row-id],[data-floating-terminal-no-drag]';

export function getFloatingTerminalDragSurface(
  target: EventTarget,
): Element | null {
  return target instanceof Element &&
    !target.closest(FLOATING_TERMINAL_NO_DRAG_SELECTOR)
    ? target.closest(FLOATING_TERMINAL_DRAG_SURFACE)
    : null;
}

export function createFloatingTerminalPanelDragActions({
  maximized,
  dragRef,
  bounds,
  focusPanelForShortcuts,
  previewUserBounds,
  commitUserBounds,
  toggleMaximized,
}: FloatingTerminalPanelDragActionsInput) {
  const handleDragStart = (event: PointerEvent<HTMLDivElement>): void => {
    const surface = getFloatingTerminalDragSurface(event.target);
    if (maximized || event.button !== 0 || !surface) {
      return;
    }
    focusPanelForShortcuts();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      bounds,
      moved: false,
    };
    surface.setPointerCapture?.(event.pointerId);
  };
  const handleDragMove = (event: PointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    // A release while the panel was closed never reached this frame; end that drag instead of following the pointer.
    if (event.buttons === 0) {
      handleDragEnd(event);
      return;
    }
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (dx === 0 && dy === 0) {
      return;
    }
    drag.moved = true;
    previewUserBounds({
      ...drag.bounds,
      left: drag.bounds.left + dx,
      top: drag.bounds.top + dy,
    });
  };
  const handleDragEnd = (event: PointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    if (drag.moved) {
      commitUserBounds();
    }
    dragRef.current = null;
  };
  const handleTitlebarDoubleClick = (
    event: MouseEvent<HTMLDivElement>,
  ): void => {
    if (event.button !== 0 || !getFloatingTerminalDragSurface(event.target)) {
      return;
    }
    event.preventDefault();
    toggleMaximized();
  };
  return {
    handleDragStart,
    handleDragMove,
    handleDragEnd,
    handleTitlebarDoubleClick,
  };
}
