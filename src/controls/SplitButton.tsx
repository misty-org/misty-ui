import type { ReactNode } from "react";
import { cn } from "../class_names";

/**
 * A button and the menu of its other choices joined into one control: the main action first (an
 * IconButton or Button), then a MenuTrigger with just its chevron, narrowed to the chevron and
 * meeting the button with no gap or corner between them. The icon sits centered in its half and the
 * chevron in its own, as Discord's microphone and headphones do, so each half's wash holds its glyph
 * in its middle. The group is named by `label`.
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
  joined = false,
  className,
}: {
  label: string;
  children: ReactNode;
  /**
   * Two flush halves sharing the outer control radius, separated by a 1px transparent gap so each
   * half owns its own hover wash (as Discord's microphone and headphones do). Give the parts the
   * `quiet` variant, so they are bare until the pointer is over one.
   */
  joined?: boolean;
  /** Layout only. */
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="split-button"
      data-joined={joined ? "" : undefined}
      className={cn(
        "inline-flex flex-none items-center",
        joined && "gap-px",
        "[&>*:first-child]:rounded-e-none [&>*:first-child]:pr-1",
        "[&>[data-icon-button]:first-child]:w-8 [&>[data-icon-button]:first-child]:px-0",
        "[&>[data-icon-button]:first-child]:justify-center",
        "[&>*:last-child]:w-[1.125rem] [&>*:last-child]:min-w-[1.125rem] [&>*:last-child]:rounded-s-none",
        "[&>*:last-child]:justify-center [&>*:last-child]:p-0",
        "[&>*:last-child:hover_svg]:text-cream-bright [&>*:last-child[data-state=open]_svg]:text-cream-bright",
        className,
      )}
    >
      {children}
    </div>
  );
}
