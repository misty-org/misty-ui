import type { ReactNode } from "react";
import { cn } from "../class_names";

/**
 * A button and the menu of its other choices joined into one control: the main action first (an
 * IconButton or Button), then a MenuTrigger with just its chevron, narrowed to the chevron and
 * meeting the button with no gap or corner between them. The space before the icon, between the
 * icon and the chevron, and after the chevron is one even step, so the pair reads as one control
 * rather than an icon with a chevron pushed to its edge. The group is named by `label`.
 *
 * ```tsx
 * <SplitButton label="Open in">
 *   <IconButton label="Open in Cursor" onClick={open}><CursorIcon /></IconButton>
 *   <DropdownMenu>
 *     <MenuTrigger iconOnly chevron label="Open in another app" />
 *     <DropdownMenuContent>…</DropdownMenuContent>
 *   </DropdownMenu>
 * </SplitButton>
 * ```
 */
export function SplitButton({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  /** Layout only. */
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="split-button"
      className={cn(
        "inline-flex flex-none items-center",
        "[&>*:first-child]:rounded-r-none [&>*:first-child]:pr-1",
        "[&>[data-icon-button]:first-child]:w-7 [&>[data-icon-button]:first-child]:pl-2",
        "[&>[data-icon-button]:first-child]:justify-start",
        "[&>*:last-child]:w-5 [&>*:last-child]:min-w-5 [&>*:last-child]:rounded-l-none",
        "[&>*:last-child]:justify-start [&>*:last-child]:p-0",
        className,
      )}
    >
      {children}
    </div>
  );
}
