import * as React from "react";

/** A place on screen, in viewport pixels, as `getBoundingClientRect` gives it. */
export interface AnchorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * An invisible box fixed over a place on screen that is no button, for a menu or popover to open
 * from: a block's handle in a document, the caret, a word that was just pasted. Put it in a
 * `DropdownMenuTrigger asChild` (or a `PopoverAnchor asChild`) and open the menu with `open`; the
 * menu then sits against `rect` as it would against a button there. It takes no pointer and no
 * focus. Where a real control is the anchor, use the control itself.
 *
 * ```tsx
 * <DropdownMenu open onOpenChange={(open) => open || close()}>
 *   <DropdownMenuTrigger asChild><AnchorAt rect={caret} /></DropdownMenuTrigger>
 *   <DropdownMenuContent>…</DropdownMenuContent>
 * </DropdownMenu>
 * ```
 */
export const AnchorAt = React.forwardRef<
  HTMLSpanElement,
  Omit<React.HTMLAttributes<HTMLSpanElement>, "style" | "children" | "className"> & { rect: AnchorRect }
>(function AnchorAt({ rect, ...props }, ref) {
  return (
    <span
      ref={ref}
      aria-hidden="true"
      tabIndex={-1}
      data-slot="anchor-at"
      {...props}
      className="pointer-events-none invisible fixed"
      style={{ left: rect.left, top: rect.top, width: Math.max(1, rect.width), height: Math.max(1, rect.height) }}
    />
  );
});
