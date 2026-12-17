// Adapted from Orca's FloatingTerminalPanelSurface, FloatingTerminalWindowControls and
// use-floating-terminal-panel-geometry. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import * as Dialog from "@radix-ui/react-dialog";
import {
  Maximize2,
  Minimize2,
  RotateCcw,
  SquareArrowOutUpRight,
  X,
} from "lucide-react";
import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "../../class_names";
import { IconButton } from "../../controls/IconButton";
import { OutOfRow, RowControls } from "../../controls/RowContext";
import { popupSurfaceClass } from "../../overlays/popup_styles";
import { uiPx } from "../../lib/ui_scale";
import {
  TerminalWorkspaceChoice,
  type TerminalWorkspaceChoiceProps,
} from "../TerminalWorkspaceBar";
import { FloatingTerminalResizeHandles } from "./FloatingTerminalResizeHandles";
import {
  FloatingTerminalToggle,
  type FloatingTerminalToggleOptions,
} from "./FloatingTerminalToggle";
export {
  normalizeFloatingTerminalToggleLayout,
  type FloatingTerminalToggleLayout,
} from "./trigger_position";
export type { FloatingTerminalToggleOptions } from "./FloatingTerminalToggle";
import {
  anchorFloatingTerminalPanelBounds,
  clampFloatingTerminalBounds,
  resolveFloatingTerminalPanelBounds,
  type FloatingTerminalLayout,
  type FloatingTerminalPanelBounds,
} from "./panel_bounds";
import {
  createFloatingTerminalPanelDragActions,
  type FloatingTerminalDrag,
} from "./panel_drag_actions";

export {
  normalizeFloatingTerminalLayout,
  type FloatingTerminalLayout,
} from "./panel_bounds";

export interface FloatingTerminalPanelProps {
  open: boolean;
  onOpenChange(open: boolean): void;
  /** Omit for keyboard-only access when the status bar is hidden. */
  trigger?: ReactElement;
  /** Opt into the dockable status-bar button and its context menu. */
  toggle?: FloatingTerminalToggleOptions;
  /** Show the client switcher in the title row without adding another toolbar. */
  workspace?: TerminalWorkspaceChoiceProps;
  maximizeShortcut?: string;
  layout?: FloatingTerminalLayout;
  /** Store geometry only after a gesture, and independently for each window and Space. */
  onLayoutChange(layout: FloatingTerminalLayout | undefined): void;
  onExpand(): void;
  children: ReactNode;
}

/** A movable terminal window above the workspace. Double-click its title to maximize or restore. */
export function FloatingTerminalPanel({
  open,
  onOpenChange,
  trigger,
  toggle,
  workspace,
  maximizeShortcut,
  layout,
  onLayoutChange,
  onExpand,
  children,
}: FloatingTerminalPanelProps) {
  const panel = useRef<HTMLDivElement>(null);
  const dragRef = useRef<FloatingTerminalDrag | null>(null);
  const stagedBoundsRef = useRef<FloatingTerminalPanelBounds | null>(null);
  const [bounds, setBounds] = useState(() =>
    resolveFloatingTerminalPanelBounds(layout),
  );
  const maximized = !!layout?.maximized;

  useLayoutEffect(() => {
    dragRef.current = null;
    stagedBoundsRef.current = null;
    if (!open) return;
    const reconcileBounds = () =>
      setBounds(resolveFloatingTerminalPanelBounds(layout));
    reconcileBounds();
    window.addEventListener("resize", reconcileBounds);
    return () => window.removeEventListener("resize", reconcileBounds);
  }, [open, layout]);

  function previewUserBounds(next: FloatingTerminalPanelBounds) {
    const clampedBounds = clampFloatingTerminalBounds(next);
    stagedBoundsRef.current = clampedBounds;
    setBounds(clampedBounds);
  }
  function commitUserBounds() {
    const next = stagedBoundsRef.current;
    if (!next) return;
    stagedBoundsRef.current = null;
    const anchoredBounds = anchorFloatingTerminalPanelBounds(
      clampFloatingTerminalBounds(next),
    );
    if (anchoredBounds)
      onLayoutChange({ bounds: anchoredBounds, maximized: false });
  }
  function toggleMaximized() {
    onLayoutChange(
      maximized && !layout?.bounds
        ? undefined
        : { ...layout, maximized: !maximized },
    );
  }
  function focusPanelForShortcuts() {
    const node = panel.current;
    if (!node || node.contains(document.activeElement)) return;
    (node.querySelector<HTMLElement>(".xterm-helper-textarea") ?? node).focus({
      preventScroll: true,
    });
  }
  const drag = createFloatingTerminalPanelDragActions({
    maximized,
    dragRef,
    bounds,
    focusPanelForShortcuts,
    previewUserBounds,
    commitUserBounds,
    toggleMaximized,
  });
  const control = trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>;
  return (
    <Dialog.Root modal={false} open={open} onOpenChange={onOpenChange}>
      {control && toggle ? (
        <FloatingTerminalToggle
          options={toggle}
          onReset={() => onLayoutChange(undefined)}
        >
          {control}
        </FloatingTerminalToggle>
      ) : (
        control
      )}
      <Dialog.Portal>
        <Dialog.Content
          ref={panel}
          aria-describedby={undefined}
          aria-label="Floating terminal"
          data-floating-terminal-panel=""
          data-status-bar-context-menu-exempt=""
          className={cn(
            "layer-workspace-overlay fixed flex min-h-0 flex-col overflow-hidden",
            popupSurfaceClass,
          )}
          style={bounds}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            focusPanelForShortcuts();
          }}
          onInteractOutside={(event) => {
            // The terminal picker and confirmations use their own portals.
            // Keep the initiating viewer mounted while the person decides.
            const target = event.target;
            if (
              target instanceof Element &&
              target.closest('[role="alertdialog"], [data-terminal-picker]')
            )
              event.preventDefault();
          }}
          onEscapeKeyDown={(event) => {
            if (
              (event.target as Element).closest(".xterm, [data-terminal-copy]")
            )
              event.preventDefault();
          }}
        >
          <OutOfRow>
            <div
              data-floating-terminal-drag-handle=""
              className="flex h-8 shrink-0 cursor-grab touch-none items-center gap-1 pr-2 pl-3 select-none active:cursor-grabbing"
              onPointerDown={drag.handleDragStart}
              onPointerMove={drag.handleDragMove}
              onPointerUp={drag.handleDragEnd}
              onPointerCancel={drag.handleDragEnd}
              onLostPointerCapture={drag.handleDragEnd}
              onDoubleClick={drag.handleTitlebarDoubleClick}
            >
              <Dialog.Title
                className={
                  workspace
                    ? "sr-only"
                    : "min-w-0 flex-1 text-control font-medium"
                }
              >
                Local terminal
              </Dialog.Title>
              {workspace && (
                <div className="flex min-w-0 flex-1">
                  <TerminalWorkspaceChoice
                    {...workspace}
                    size="sm"
                    compact={bounds.width < uiPx(360)}
                  />
                </div>
              )}
              <RowControls>
                {layout && (
                  <IconButton
                    label="Reset floating terminal layout"
                    onClick={() => onLayoutChange(undefined)}
                  >
                    <RotateCcw />
                  </IconButton>
                )}
                <IconButton
                  label="Open in Terminal mode"
                  onClick={() => {
                    onOpenChange(false);
                    onExpand();
                  }}
                >
                  <SquareArrowOutUpRight />
                </IconButton>
                <IconButton
                  label={
                    maximized
                      ? "Restore floating terminal"
                      : "Maximize floating terminal"
                  }
                  aria-pressed={maximized}
                  shortcut={maximizeShortcut}
                  onClick={toggleMaximized}
                >
                  {maximized ? <Minimize2 /> : <Maximize2 />}
                </IconButton>
                <Dialog.Close asChild>
                  <IconButton label="Close floating terminal">
                    <X />
                  </IconButton>
                </Dialog.Close>
              </RowControls>
            </div>
            <div className="min-h-0 min-w-0 flex-1 overflow-hidden pr-1 pb-1 pl-2">
              {children}
            </div>
            {!maximized && (
              <FloatingTerminalResizeHandles
                bounds={bounds}
                onPreviewBounds={previewUserBounds}
                onCommitBounds={commitUserBounds}
              />
            )}
          </OutOfRow>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
