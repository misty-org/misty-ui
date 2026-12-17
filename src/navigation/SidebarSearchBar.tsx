import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "../class_names";
import { SearchField } from "../controls/SearchField";

export type SidebarSearchBarProps = Omit<
  ComponentPropsWithoutRef<typeof SearchField>,
  "containerClassName" | "framed"
> & {
  /** Optional trailing icon controls, such as an unread filter toggle. */
  actions?: ReactNode;
  /** Layout classes on the outer search wrapper. */
  wrapperClassName?: string;
};

/**
 * A pinned search bar for sidebars, matching the Studio sidebar's search surface and density.
 * Sits above a scrollable navigation list with optional trailing filter actions.
 */
export function SidebarSearchBar({
  actions,
  wrapperClassName,
  className,
  ...props
}: SidebarSearchBarProps) {
  return (
    <div
      className={cn(
        "mx-2 mt-2 mb-1 flex shrink-0 items-center gap-1",
        wrapperClassName,
      )}
      data-sidebar-search=""
    >
      <SearchField
        containerClassName="min-w-0 flex-1"
        className={cn("min-w-0 flex-1", className)}
        {...props}
      />
      {actions ? (
        <div className="flex shrink-0 items-center">{actions}</div>
      ) : null}
    </div>
  );
}
