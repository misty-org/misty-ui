// Adapted from Orca's FloatingTerminalToggleButton and FloatingTerminalIconContextMenu.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { EyeOff, PanelBottom, PanelTop, RotateCcw } from "lucide-react";
import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type PointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { OutOfRow } from "../../controls/RowContext";
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
} from "../../overlays/ContextMenu";
import { MenuItem, MenuSeparator } from "../../overlays/MenuItem";
import { popupSurfaceClass } from "../../overlays/popup_styles";
import { cn } from "../../class_names";
import {
  anchorFloatingTerminalTriggerPosition,
  clampFloatingTerminalTriggerPosition,
  getDefaultFloatingTerminalTriggerCommittedPosition,
  keepFloatingTerminalTriggerClear,
  resolveFloatingTerminalTriggerPosition,
  shouldReconcileFloatingTerminalTriggerPosition,
  type FloatingTerminalToggleLayout,
  type FloatingTerminalTriggerPosition,
} from "./trigger_position";
import { useFloatingTerminalTriggerKeepClearRects } from "./trigger_keep_clear";

export interface FloatingTerminalToggleOptions {
  layout?: FloatingTerminalToggleLayout;
  onLayoutChange(layout: FloatingTerminalToggleLayout): void;
  onHide(): void;
  /** The bar itself may be hidden while its detached button remains visible. */
  barVisible?: boolean;
}

const DRAG_THRESHOLD = 4;
function DetachedToggle({
  layout,
  onLayoutChange,
  children,
}: FloatingTerminalToggleOptions & {
  children: ReactElement;
}) {
  const committed = layout?.position;
  const current = () =>
    resolveFloatingTerminalTriggerPosition(
      committed ?? getDefaultFloatingTerminalTriggerCommittedPosition(),
      committed ? "user" : "default",
    );
  const [position, setPosition] = useState(current);
  const keepClear = useFloatingTerminalTriggerKeepClearRects();
  const [dragging, setDragging] = useState(false);
  const shown = dragging
    ? position
    : keepFloatingTerminalTriggerClear(position, keepClear);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    left: number;
    top: number;
    staged?: FloatingTerminalTriggerPosition;
  } | null>(null);
  const suppressClickRef = useRef(false);

  useLayoutEffect(() => {
    function reconcile() {
      if (
        !dragRef.current &&
        shouldReconcileFloatingTerminalTriggerPosition(
          committed ? "user" : "default",
        )
      )
        setPosition(current());
    }
    reconcile();
    window.addEventListener("resize", reconcile);
    return () => window.removeEventListener("resize", reconcile);
  }, [committed]);

  function commit(next: FloatingTerminalTriggerPosition) {
    const clamped = clampFloatingTerminalTriggerPosition(next);
    const anchored = anchorFloatingTerminalTriggerPosition(clamped);
    if (anchored) {
      setPosition(clamped);
      onLayoutChange({ floating: true, position: anchored });
    }
  }
  function handlePointerDown(event: PointerEvent<HTMLSpanElement>) {
    if (
      event.button !== 0 ||
      dragRef.current ||
      !(event.target instanceof Element)
    )
      return;
    suppressClickRef.current = false;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      left: shown.left,
      top: shown.top,
    };
    const target = event.target.closest("button") ?? event.currentTarget;
    target.setPointerCapture?.(event.pointerId);
  }
  function handlePointerMove(event: PointerEvent<HTMLSpanElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX,
      dy = event.clientY - drag.startY;
    if (!drag.staged && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    setDragging(true);
    drag.staged = clampFloatingTerminalTriggerPosition({
      left: drag.left + dx,
      top: drag.top + dy,
    });
    setPosition(drag.staged);
  }
  function handlePointerEnd(event: PointerEvent<HTMLSpanElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    suppressClickRef.current = !!drag.staged;
    if (drag.staged && event.type === "pointerup")
      commit(keepFloatingTerminalTriggerClear(drag.staged, keepClear));
    else setPosition(current());
    setDragging(false);
  }
  return createPortal(
    <OutOfRow>
      <span
        data-floating-terminal-toggle="floating"
        data-status-bar-context-menu-exempt=""
        className={cn(
          "layer-workspace-overlay fixed grid size-[36px] touch-none place-items-center [&_button]:cursor-grab [&_button]:active:cursor-grabbing",
          popupSurfaceClass,
        )}
        style={{ left: shown.left, top: shown.top }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onLostPointerCapture={handlePointerEnd}
        onKeyDown={(event) => {
          if (
            !event.altKey ||
            !event.shiftKey ||
            !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
              event.key,
            )
          )
            return;
          event.preventDefault();
          event.stopPropagation();
          commit({
            left:
              shown.left +
              (event.key === "ArrowLeft"
                ? -16
                : event.key === "ArrowRight"
                  ? 16
                  : 0),
            top:
              shown.top +
              (event.key === "ArrowUp"
                ? -16
                : event.key === "ArrowDown"
                  ? 16
                  : 0),
          });
        }}
        onClickCapture={(event) => {
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        {children}
      </span>
    </OutOfRow>,
    document.body,
  );
}

export function FloatingTerminalToggle({
  options,
  onReset,
  children,
}: {
  options: FloatingTerminalToggleOptions;
  onReset(): void;
  children: ReactElement;
}) {
  const floating = !!options.layout?.floating;
  const trigger = <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>;
  return (
    <ContextMenu>
      {floating ? (
        <DetachedToggle {...options}>{trigger}</DetachedToggle>
      ) : (
        <span
          className="inline-flex"
          data-status-bar-context-menu-exempt=""
          data-floating-terminal-toggle="status-bar"
        >
          {trigger}
        </span>
      )}
      <ContextMenuContent>
        <MenuItem
          label={floating ? "Move to status bar" : "Move to floating button"}
          icon={floating ? PanelBottom : PanelTop}
          disabled={floating && options.barVisible === false}
          onSelect={() =>
            options.onLayoutChange({ ...options.layout, floating: !floating })
          }
        />
        <MenuItem
          label="Reset position and size"
          icon={RotateCcw}
          onSelect={() => {
            options.onLayoutChange({ floating });
            onReset();
          }}
        />
        <MenuSeparator />
        <MenuItem
          label="Hide floating terminal button"
          icon={EyeOff}
          onSelect={options.onHide}
        />
      </ContextMenuContent>
    </ContextMenu>
  );
}
