import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as React from "react";

import { cn } from "../class_names";
import { FooterControls } from "../controls/RowContext";
import { useControllable } from "../lib/controllable";
import { SheetRoot, SheetSurface, type SheetDetent } from "./SheetSurface";

export type BottomSheetDetent = SheetDetent;

export type BottomSheetProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Where it may rest, lowest first: shares of the room above the keyboard (`1` reaches the status
   * bar) or `content`, as tall as what it holds. Defaults to `["content"]`.
   */
  detents?: readonly BottomSheetDetent[];
  /** Which detent it opens at. */
  initialDetent?: number;
  /** Told each time it settles on another detent, after a drag. */
  onDetentChange?: (index: number) => void;
  /** Off for a sheet only its own buttons may close: it rubber-bands instead of following down. */
  dismissible?: boolean;
  /** Its accessible name, when no `BottomSheetTitle` names it. */
  label?: string;
  /** `card` (the default) for a sheet of its own; `page` for one that holds a page. */
  fill?: "card" | "page";
  children?: React.ReactNode;
};

/**
 * A sheet that rises from the bottom of a phone's screen, as iOS's do: over the scrim, its top
 * corners rounded, with a grab bar. It rests on its `detents` and is dragged between them; dragged
 * down past the lowest it closes, as Escape and a press on the scrim do (unless `dismissible` is
 * off). A drag inside content that scrolls goes to the content until it is at its top. It sits
 * above the keyboard and moves only by springs on the compositor. Only on touch: on a computer the
 * same job is a `Dialog` or a `Popover`, and on touch those already draw as this sheet, so a
 * feature uses this directly only for a sheet with no desktop twin.
 */
function BottomSheet({
  open,
  defaultOpen,
  onOpenChange,
  detents,
  initialDetent,
  onDetentChange,
  dismissible = true,
  label,
  fill = "card",
  children,
}: BottomSheetProps) {
  const [isOpen, setOpen] = useControllable(open, defaultOpen ?? false, onOpenChange);
  return (
    <SheetRoot open={isOpen} onOpenChange={setOpen}>
      <SheetSurface
        detents={detents}
        initialDetent={initialDetent}
        onDetentChange={onDetentChange}
        dismissible={dismissible}
        label={label}
        fill={fill}
      >
        {children}
      </SheetSurface>
    </SheetRoot>
  );
}

/** A sheet's top row: its title and, at its end, its own controls. */
function BottomSheetHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="bottom-sheet-header"
      className={cn("flex min-h-(--touch-header) shrink-0 touch-none items-center gap-2 px-4", className)}
      {...props}
    />
  );
}

/** A sheet's title, its accessible name. */
const BottomSheetTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    data-slot="bottom-sheet-title"
    className={cn("min-w-0 flex-1 text-title font-semibold text-cream-bright", className)}
    {...props}
  />
));
BottomSheetTitle.displayName = "BottomSheetTitle";

/** What a sheet holds, between its header and footer; the sheet scrolls it. */
function BottomSheetBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="bottom-sheet-body"
      className={cn("flex min-w-0 flex-col gap-2 px-4 pb-4", className)}
      {...props}
    />
  );
}

/**
 * A sheet's buttons, one under another across its width at the footer's size, the primary last so
 * it sits under the thumb.
 */
function BottomSheetFooter({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="bottom-sheet-footer"
      className={cn("mt-auto flex shrink-0 flex-col items-stretch gap-2 px-4 pb-4", className)}
      {...props}
    >
      <FooterControls>{children}</FooterControls>
    </div>
  );
}

export { BottomSheet, BottomSheetBody, BottomSheetFooter, BottomSheetHeader, BottomSheetTitle };
