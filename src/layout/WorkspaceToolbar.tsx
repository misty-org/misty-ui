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
import { Kbd } from "../display/Kbd";
import { OverflowFadeText } from "./OverflowFadeText";
import { ToolbarWalkers } from "./ToolbarWalkers";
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

export interface WorkspaceCommandBarProps {
  /** Visible prompt or current context inside the centered command bar. */
  label?: string;
  /** Accessible name if different from `label`. */
  ariaLabel?: string;
  /** Formatted shortcut hint (e.g. "⌘K"), omitted when empty. */
  shortcut?: string;
  onOpen: () => void;
}

/** Centered command/search pill for the desktop title bar. */
export function WorkspaceCommandBar({
  label = "Search",
  ariaLabel,
  shortcut,
  onOpen,
}: WorkspaceCommandBarProps) {
  return (
    <button
      type="button"
      data-workspace-command=""
      aria-label={ariaLabel ?? label}
      aria-haspopup="dialog"
      onClick={onOpen}
      className={cn(
        "flex h-(--ui-control-size) min-w-0 items-center gap-(--ui-row-gap)",
        "rounded-(--ui-control-radius) border border-charcoal-border px-2.5",
        "text-control text-cream-muted transition-colors",
        "hover:text-cream-bright focus-visible:text-cream-bright",
      )}
    >
      <Search className="size-(--ui-icon) shrink-0 stroke-[1.75]" aria-hidden />
      <span className="min-w-0 flex-1 text-left">
        <OverflowFadeText>{label}</OverflowFadeText>
      </span>
      {shortcut ? (
        <Kbd size="micro" outline={false}>
          {shortcut}
        </Kbd>
      ) : null}
    </button>
  );
}

export interface WorkspaceToolbarProps {
  gridColumn: number | string;
  /** Reserve the macOS window controls when the left drawer owns the inset. */
  clearsLights?: boolean;
  sidebarButton?: ReactNode;
  history: ReactNode;
  /** Centered command/search control; replaces the inline search icon button when provided. */
  center?: ReactNode;
  onSearch?: () => void;
  /** Formatted shortcut for the search icon button (e.g. "⌘K"). */
  searchShortcut?: string;
  /** Mark ids (such as `engine:claude`) that walk along the bar's bottom edge between its controls, behind every control. */
  walkers?: readonly string[];
  children: ReactNode;
}

/** Shared desktop title bar. Keeps navigation on the left, optional command bar centered, and actions on the right. */
export function WorkspaceToolbar({
  gridColumn,
  clearsLights,
  sidebarButton,
  history,
  center,
  onSearch,
  searchShortcut,
  walkers,
  children,
}: WorkspaceToolbarProps) {
  return (
    <div
      className={cn("flex min-w-0 items-center", windowToolbarClass)}
      style={{ gridColumn, gridRow: 2 }}
      data-window-toolbar="beside-drawer"
      data-window-toolbar-centered={center ? "" : undefined}
      data-misty-window-titlebar-region="true"
    >
      {walkers?.length ? <ToolbarWalkers marks={walkers} /> : null}
      <div
        className={cn(
          "misty-sidebar-head flex h-(--ui-window-header) shrink-0 items-center",
          "pt-[var(--pane-seam-top,0px)]",
          !clearsLights && "pl-[var(--pane-seam-left,0px)]",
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
        {!center && onSearch ? (
          <IconButton
            label="Search"
            shortcut={searchShortcut}
            aria-haspopup="dialog"
            onClick={onSearch}
          >
            <Search />
          </IconButton>
        ) : null}
      </div>
      {center ? (
        <div
          data-workspace-command-slot=""
          data-misty-window-titlebar-region="true"
          className="flex h-(--ui-window-header) min-w-0 items-center justify-center px-2 pt-[var(--pane-seam-top,0px)]"
        >
          {center}
        </div>
      ) : null}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
