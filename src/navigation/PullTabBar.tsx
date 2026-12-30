import { MenuChevron } from "../overlays/MenuChevron";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { SidewaysScroll } from "../layout/SidewaysScroll";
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
 * after the last tab and stays visible when the tabs overflow.
 *
 * ```tsx
 * <PullTabBar label="Project views" trailing={<PullTab label="New view" icon={Plus} onSelect={…} />}>
 *   <PullTab active icon={Kanban} label="Board" onSelect={…} menu={<MenuItem … />} />
 * </PullTabBar>
 * ```
 */
export function PullTabBar({
  label,
  children,
  trailing,
  tools,
  className,
}: {
  /** Accessible name of the tab strip. */
  label: string;
  children: ReactNode;
  /** Appears after the tabs and stays visible on overflow, such as "+ New view". */
  trailing?: ReactNode;
  /** What acts on the open tab, such as its search and filter, at the bar's far end. */
  tools?: ReactNode;
  /** Layout only. */
  className?: string;
}) {
  return (
    <div
      data-slot="pull-tab-bar"
      className={cn(
        "relative flex w-full min-w-0 shrink-0 items-end gap-1 px-(--ui-bar-inset)",
        "after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-charcoal-border",
        className,
      )}
    >
      <SidewaysScroll role="tablist" aria-label={label} className="flex-initial gap-1">
        {children}
      </SidewaysScroll>
      {trailing != null && <div className="shrink-0">{trailing}</div>}
      {tools != null && (
        <div className="ml-auto flex shrink-0 items-center gap-(--ui-control-gap) self-center pl-2">{tools}</div>
      )}
    </div>
  );
}

/**
 * One pull tab inside a `PullTabBar`. A tab with a menu always shows its chevron. Opening
 * the menu leaves the selected tab unchanged.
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
  /** Omit for a trailing action that does not select a tab. */
  active?: boolean;
  label: string;
  icon?: IconSource;
  onSelect: () => void;
  onDoubleClick?: () => void;
  /** Menu items shown when the tab's chevron is pressed. */
  menu?: ReactNode;
  /** Accessible name for the tab's menu trigger. */
  menuLabel?: string;
}) {
  const showMenu = Boolean(menu);
  const tab = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (active) tab.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [active]);

  return (
    <div
      ref={tab}
      data-slot="pull-tab"
      data-active={active || undefined}
      className={cn(
        "relative flex h-8 max-w-52 items-center rounded-t-(--ui-control-radius) border border-b-0 transition-colors",
        showMenu ? "min-w-26" : "shrink-0",
        active
          ? "z-[1] border-charcoal-border bg-charcoal-bg text-cream-bright"
          : "border-transparent text-cream-muted hover:bg-control-hover hover:text-cream",
      )}
    >
      <button
        type="button"
        role={active === undefined ? undefined : "tab"}
        aria-selected={active}
        onClick={onSelect}
        onDoubleClick={onDoubleClick}
        className={cn(
          "inline-flex h-full min-w-0 flex-1 cursor-pointer items-center gap-1 text-control font-medium whitespace-nowrap outline-none select-none",
          "focus-visible:bg-control-hover focus-visible:text-cream-bright",
          "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-(--ui-icon)",
          showMenu ? "rounded-tl-(--ui-control-radius) px-(--ui-control-inset)" : "rounded-t-(--ui-control-radius) px-(--ui-control-inset)",
        )}
      >
        {renderIcon(icon)}
        <OverflowFadeText full>{label}</OverflowFadeText>
      </button>
      {showMenu ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={menuLabel}
              className={cn(
                "mr-1 inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-(--ui-control-radius)",
                "text-cream-muted outline-none transition-colors",
                "hover:bg-control-hover hover:text-cream-bright focus-visible:bg-control-hover focus-visible:text-cream-bright",
                "data-[state=open]:bg-control-active data-[state=open]:text-cream-bright",
              )}
            >
              <MenuChevron />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start">
            {menu}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  );
}
