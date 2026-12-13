import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../class_names";
import { renderIcon, type IconSource } from "../layout/ActionBar";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../overlays/DropdownMenu";

/**
 * A full-width strip of pull tabs resting on a bottom hairline, as GitHub Projects' view tabs:
 * the chosen tab rises out of the page with rounded top corners and a top-and-sides hairline that
 * opens into the work below it, and an optional `trailing` action (such as "+ New view") sits
 * right after the tabs.
 *
 * ```tsx
 * <PullTabBar label="Project views" trailing={<Button variant="quiet" size="sm" icon={Plus}>New view</Button>}>
 *   <PullTab active icon={Kanban} label="Board" onSelect={…} menu={<MenuItem … />} />
 * </PullTabBar>
 * ```
 */
export function PullTabBar({
  label,
  children,
  trailing,
  className,
}: {
  /** Accessible name of the tab strip. */
  label: string;
  children: ReactNode;
  /** Sits right after the tabs on the same strip, such as "+ New view". */
  trailing?: ReactNode;
  /** Layout only. */
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      data-slot="pull-tab-bar"
      className={cn(
        "relative flex w-full min-w-0 shrink-0 items-end gap-0.5 overflow-x-auto px-3",
        "after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-charcoal-border",
        className,
      )}
    >
      {children}
      {trailing ? <div className="mb-1 ml-1 flex shrink-0 items-center">{trailing}</div> : null}
    </div>
  );
}

/**
 * One pull tab inside a `PullTabBar`. When `active` and `menu` is given, a chevron inside the tab
 * opens its menu (Rename, Duplicate, Delete).
 */
export function PullTab({
  active,
  label,
  icon,
  onSelect,
  onDoubleClick,
  menu,
  menuLabel = "View options",
}: {
  active: boolean;
  label: string;
  icon?: IconSource;
  onSelect: () => void;
  onDoubleClick?: () => void;
  /** Menu items shown when the active tab's chevron is pressed. */
  menu?: ReactNode;
  /** Accessible name for the tab's menu trigger. */
  menuLabel?: string;
}) {
  const showMenu = active && Boolean(menu);
  return (
    <div
      data-slot="pull-tab"
      data-active={active || undefined}
      className={cn(
        "relative flex h-8 max-w-52 shrink-0 items-center rounded-t-md border border-b-0 transition-colors",
        active
          ? "z-[1] border-charcoal-border bg-charcoal-bg text-cream-bright"
          : "border-transparent text-cream-muted hover:bg-control-hover hover:text-cream",
      )}
    >
      <button
        type="button"
        role="tab"
        aria-selected={active}
        onClick={onSelect}
        onDoubleClick={onDoubleClick}
        className={cn(
          "inline-flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 text-control font-medium whitespace-nowrap outline-none select-none",
          "focus-visible:bg-control-hover focus-visible:text-cream-bright",
          "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
          showMenu ? "rounded-tl-md pl-3 pr-1.5" : "rounded-t-md px-3",
        )}
      >
        {renderIcon(icon)}
        <OverflowFadeText>{label}</OverflowFadeText>
      </button>
      {showMenu ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={menuLabel}
              className={cn(
                "mr-1 inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm",
                "text-cream-muted outline-none transition-colors",
                "hover:bg-control-hover hover:text-cream-bright focus-visible:bg-control-hover focus-visible:text-cream-bright",
                "data-[state=open]:bg-control-active data-[state=open]:text-cream-bright",
              )}
            >
              <ChevronDown className="size-3.5" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">{menu}</DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  );
}
