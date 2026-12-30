import type { ReactNode } from "react";
import "../navigation/workbench/workbench.css";
import { cn } from "../class_names";
import { Surface, type SurfaceProps } from "../display/Surface";

export interface AppWorkspaceShellProps extends SurfaceProps {
  /** The edge occupied by navigation. The other column gets the remaining width. */
  side: "left" | "right";
  /** The native window edge on row 1 and the title bar on row 2. */
  header?: ReactNode;
  /** The rail spans rows 3 and 4. The adjacent sidebar ends above the status bar. */
  navigation?: ReactNode;
  /** The status strip spans the framed page on row 4. Leaving it out releases the row. */
  statusBar?: ReactNode;
  /**
   * A panel floating beside the page in a frame of its own, across from the navigation: row 3,
   * column 3 with the navigation on the left, column 1 with it on the right.
   */
  floatingPanel?: ReactNode;
  /** Positioned panes on row 3, alongside backdrop layers and overlays. */
  children?: ReactNode;
}

/**
 * The desktop window frame. Navigation, title bar and status bar share the chrome
 * color around the workspace. Each slot is a direct grid child and supplies its
 * own grid coordinates. PaneFrame owns the inset, corners and native view seams.
 */
export function AppWorkspaceShell({
  side,
  header,
  navigation,
  statusBar,
  floatingPanel,
  children,
  className,
  ...surface
}: AppWorkspaceShellProps) {
  const hasStatus = statusBar != null && typeof statusBar !== "boolean";
  const hasFloatingPanel = floatingPanel != null && typeof floatingPanel !== "boolean";
  // A wrapper or isolated stacking context here would separate the native page,
  // the pane's edge mask and the overlays that must stay above both.
  return (
    <Surface
      tone="chrome"
      data-slot="app-workspace-shell"
      data-shell-card=""
      data-shell-side={side}
      data-shell-card-no-status-bar={hasStatus ? undefined : ""}
      data-shell-floating-panel={hasFloatingPanel ? "" : undefined}
      className={cn(
        "grid h-full min-h-0 min-w-0 overflow-clip",
        hasStatus
          ? "grid-rows-[auto_auto_minmax(0,1fr)_auto] [--shell-status-height:var(--ui-bottom-bar)]"
          : "grid-rows-[auto_auto_minmax(0,1fr)_0px] pb-[var(--pane-seam-top,0px)] [--shell-status-height:0px]",
        side === "right"
          ? hasFloatingPanel
            ? "grid-cols-[auto_minmax(0,1fr)_auto]"
            : "grid-cols-[minmax(0,1fr)_auto]"
          : hasFloatingPanel
            ? "grid-cols-[auto_minmax(0,1fr)_auto]"
            : "grid-cols-[auto_minmax(0,1fr)]",
        className,
      )}
      {...surface}
    >
      {navigation}
      {header}
      {children}
      {hasFloatingPanel ? floatingPanel : null}
      {hasStatus ? statusBar : null}
    </Surface>
  );
}
