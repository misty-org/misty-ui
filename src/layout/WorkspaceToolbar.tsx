import {
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Search,
} from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../class_names";
import { IconButton } from "../controls/IconButton";
import { windowToolbarClass } from "./window_toolbar";
import "../navigation/workbench/workbench.css";
import "./workspace_toolbar.css";

const sidebarIcons = {
  left: { open: PanelLeftOpen, close: PanelLeftClose },
  right: { open: PanelRightOpen, close: PanelRightClose },
};

/** The arrow shows which way the sidebar will move on click. */
export function SidebarToggle({
  side,
  collapsed,
  onToggle,
}: {
  side: "left" | "right";
  collapsed: boolean;
  onToggle: () => void;
}) {
  const Icon = sidebarIcons[side][collapsed ? "open" : "close"];
  return (
    <IconButton
      label={collapsed ? "Show the sidebar" : "Hide the sidebar"}
      aria-pressed={!collapsed}
      onClick={onToggle}
    >
      <Icon />
    </IconButton>
  );
}

export interface WorkspaceToolbarProps {
  gridColumn: number | string;
  /** Reserve the macOS window controls when the left drawer owns the inset. */
  clearsLights?: boolean;
  sidebarButton?: ReactNode;
  history: ReactNode;
  onSearch: () => void;
  children: ReactNode;
}

/** Shared desktop title bar. Keep navigation buttons outside the scrolling tab strip. */
export function WorkspaceToolbar({
  gridColumn,
  clearsLights,
  sidebarButton,
  history,
  onSearch,
  children,
}: WorkspaceToolbarProps) {
  return (
    <div
      className={cn("flex min-w-0 items-center", windowToolbarClass)}
      style={{ gridColumn, gridRow: 2 }}
      data-window-toolbar="beside-drawer"
      data-misty-window-titlebar-region="true"
    >
      <div
        className={cn(
          "misty-sidebar-head flex h-(--ui-window-header) shrink-0 items-center",
          "pt-[var(--pane-seam-top,0px)]",
          !clearsLights && "pl-3",
        )}
        data-misty-window-titlebar-region="true"
        data-clears-lights={clearsLights || undefined}
        data-browser-toolbar
        data-sidebar
      >
        {sidebarButton}
        <div data-workspace-history="" className="flex items-center">
          {history}
        </div>
        <IconButton label="Search" onClick={onSearch}>
          <Search />
        </IconButton>
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
