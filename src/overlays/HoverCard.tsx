import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import * as React from "react";

import { cn } from "../class_names";
import { Text } from "../display/Text";
import { useTouch } from "../lib/FormFactor";
import { popupMotionClass, popupSurfaceClass } from "./popup_styles";
import type { TooltipSide } from "./Tooltip";

/** How long the pointer rests on a row before its card opens. */
const openAfter = 450;
/** Right after one card closes, the next opens at once, so running down a list reads as one card. */
const staysWarm = 300;
/** The card keeps its own time, so the primitive's never comes. The longest a timer can wait. */
const never = 2 ** 31 - 1;

let lastClosed = 0;

export interface HoverCardProps {
  /** What the card says, `HoverCardTitle` then `HoverCardRow`s. Drawn only while it is open. */
  card: () => React.ReactNode;
  /** Defaults to right, beside a sidebar; it flips when there's no room. */
  side?: TooltipSide;
  /** The one row it is about. It must take a ref and pointer handlers. */
  children: React.ReactElement;
}

/**
 * A small card beside a row while the pointer rests on it: the row's name in full, then a few facts
 * it has no room for, each behind its glyph. It only says things, so it never takes the pointer and
 * holds no buttons; what matters most is still on the row itself. It steps aside for the row's own
 * tools and on any press, and is never drawn on a touch screen.
 *
 * ```tsx
 * <HoverCard card={() => (
 *   <>
 *     <HoverCardTitle>{thread.title}</HoverCardTitle>
 *     <HoverCardRow icon={<Folder />}>misty</HoverCardRow>
 *   </>
 * )}>
 *   <RowItem hover="row">…</RowItem>
 * </HoverCard>
 * ```
 */
export function HoverCard({ card, side = "right", children }: HoverCardProps) {
  const touch = useTouch();
  const [open, setOpen] = React.useState(false);
  const timer = React.useRef<number | undefined>(undefined);
  /** Pressed or dismissed: nothing more until the pointer leaves the row. */
  const done = React.useRef(false);
  /** The primitive also reports a close as the pointer leaves, which dismisses nothing. */
  const over = React.useRef(false);

  const close = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    if (!open) return;
    lastClosed = Date.now();
    setOpen(false);
  };
  React.useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      timer.current = undefined;
    },
    [],
  );

  if (touch) return children;

  const rest = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch" || event.buttons) return;
    over.current = true;
    const target = event.target as Element;
    // A menu's portal still sends its events up through the row that opened it.
    const here = event.currentTarget.contains(target);
    if (!here || target.closest('[data-slot="row-tools"]')) return close();
    if (open || done.current || timer.current !== undefined) return;
    const wait = Date.now() - lastClosed < staysWarm ? 0 : openAfter;
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setOpen(true);
    }, wait);
  };

  return (
    <TooltipPrimitive.Provider delayDuration={never} disableHoverableContent>
      <TooltipPrimitive.Root
        open={open}
        onOpenChange={(next) => {
          if (next) return;
          done.current = over.current;
          close();
        }}
      >
        <TooltipPrimitive.Trigger
          asChild
          onFocus={(event) => event.preventDefault()}
          onPointerMove={rest}
          onPointerDownCapture={() => {
            done.current = true;
            close();
          }}
          onPointerLeave={() => {
            close();
            over.current = false;
            done.current = false;
          }}
        >
          {children}
        </TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            side={side}
            align="start"
            sideOffset={8}
            collisionPadding={8}
            data-slot="hover-card"
            data-popup-surface=""
            className={cn(
              popupSurfaceClass,
              popupMotionClass,
              "layer-tooltip pointer-events-none grid w-72 max-w-(--radix-tooltip-content-available-width) grid-cols-[minmax(0,1fr)] gap-1.5 p-3 select-none",
            )}
          >
            {open ? card() : null}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}

/** The row's name in full, on as many as three lines. */
export function HoverCardTitle({ children }: { children: React.ReactNode }) {
  return (
    <span className="line-clamp-3 pb-0.5 text-control font-medium text-cream-bright [overflow-wrap:anywhere]">
      {children}
    </span>
  );
}

/** One fact, behind the glyph or mark that says what it is. */
export function HoverCardRow({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Text as="span" bare size="meta" tone="muted" className="flex min-w-0 items-center gap-2">
      <span
        aria-hidden="true"
        className="flex size-(--ui-icon) shrink-0 items-center justify-center [&>svg]:size-(--ui-icon-detail)"
      >
        {icon}
      </span>
      <span className="min-w-0 truncate">{children}</span>
    </Text>
  );
}
