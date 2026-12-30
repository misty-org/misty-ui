"use client";
import { resolveOverlayAlign, useOverlaySide } from "./OverlaySide";
import { OutOfRow } from "../controls/RowContext";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Search, X } from "lucide-react";
import * as React from "react";

import {
  pickerSearchInputClass,
  pickerSearchRowClass,
  popoverContentClass,
  popoverKindClass,
  popoverSizeClass,
  type PopoverKind,
  type PopoverSize,
} from "./popup_styles";
import { cn } from "../class_names";
import { IconButton } from "../controls/IconButton";
import { Text } from "../display/Text";
import { useTouch } from "../lib/FormFactor";
import { Slot } from "@radix-ui/react-slot";
import { SheetRoot, SheetSurface, type SheetDetent } from "./SheetSurface";
import { createTouchRoot } from "./TouchRoot";

const touchPopover = createTouchRoot("dialog");

const Popover = (props: React.ComponentProps<typeof PopoverPrimitive.Root>) =>
  useTouch() ? <touchPopover.Root {...props} /> : <PopoverPrimitive.Root {...props} />;
Popover.displayName = PopoverPrimitive.Root.displayName;

const PopoverTrigger = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Trigger>
>((props, ref) =>
  useTouch() ? (
    <touchPopover.Trigger ref={ref} {...props} />
  ) : (
    <PopoverPrimitive.Trigger ref={ref} {...props} />
  ),
);
PopoverTrigger.displayName = PopoverPrimitive.Trigger.displayName;

const PopoverAnchor = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Anchor>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Anchor>
>(({ asChild, virtualRef, ...props }, ref) => {
  const touch = useTouch();
  if (!touch) {
    return <PopoverPrimitive.Anchor ref={ref} asChild={asChild} virtualRef={virtualRef} {...props} />;
  }
  const Element: React.ElementType = asChild ? Slot : "div";
  return <Element ref={ref} {...props} />;
});
PopoverAnchor.displayName = PopoverPrimitive.Anchor.displayName;

const PopoverClose = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Close>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Close>
>((props, ref) =>
  useTouch() ? (
    <touchPopover.Close ref={ref} {...props} />
  ) : (
    <PopoverPrimitive.Close ref={ref} {...props} />
  ),
);
PopoverClose.displayName = PopoverPrimitive.Close.displayName;

const touchDetents: Record<PopoverKind, readonly SheetDetent[]> = {
  panel: ["content"],
  list: ["content"],
  flush: [0.6, 1],
};

function TouchPopoverContent({
  kind,
  label,
  children,
}: {
  kind: PopoverKind;
  label?: string;
  children?: React.ReactNode;
}) {
  const root = touchPopover.useRoot();
  const open = root?.open ?? false;
  const setOpen = React.useCallback((next: boolean) => root?.setOpen(next), [root]);
  return (
    <SheetRoot open={open} onOpenChange={setOpen}>
      <SheetSurface
        detents={touchDetents[kind]}
        label={label ?? "Details"}
        inset={kind === "panel"}
        contentProps={{ "aria-describedby": undefined, "data-kind": kind }}
      >
        <OutOfRow>{children}</OutOfRow>
      </SheetSurface>
    </SheetRoot>
  );
}

type PopoverContentProps = Omit<
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>,
  "className"
> & {
  /** sm 288, md 324 (the default), lg 360, xl 432, or the trigger's own width. */
  size?: PopoverSize;
  /** What it holds: a `panel` (the default), menu-like rows (`list`), or edge to edge (`flush`). */
  kind?: PopoverKind;
};

const PopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  PopoverContentProps
>(
  (
    {
      size = "md",
      kind = "panel",
      align = "center",
      side,
      sideOffset = 4,
      collisionPadding = 8,
      forceMount,
      children,
      ...props
    },
    ref,
  ) => {
    const placement = useOverlaySide();
    const resolvedSide = side ?? placement;
    const resolvedAlign = resolveOverlayAlign(resolvedSide, align);
    const touch = useTouch();
    if (touch) {
      return (
        <TouchPopoverContent kind={kind} label={props["aria-label"]}>
          {children}
        </TouchPopoverContent>
      );
    }
    return (
      <PopoverPrimitive.Portal forceMount={forceMount}>
        <PopoverPrimitive.Content
          ref={ref}
          forceMount={forceMount}
          data-slot="popover-content"
          data-kind={kind}
          align={resolvedAlign}
          side={resolvedSide}
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          className={cn(
            popoverContentClass,
            popoverSizeClass[size],
            popoverKindClass[kind],
          )}
          {...props}
        >
          <OutOfRow>{children}</OutOfRow>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    );
  },
);
PopoverContent.displayName = PopoverPrimitive.Content.displayName;

/**
 * A panel's first row: its title, a muted detail at the end (a count, a total), and the button
 * that closes it. Leave `close` off only where the panel closes itself as you act in it.
 */
function PopoverHeader(props: {
  title: React.ReactNode;
  detail?: React.ReactNode;
  close?: boolean;
}) {
  return (
    <div data-slot="popover-header" className="flex min-h-6 min-w-0 items-center gap-2">
      <Text size="control" weight="semibold" tone="default" className="min-w-0 flex-1">
        {props.title}
      </Text>
      {props.detail ? (
        <Text size="meta" tone="muted" className="shrink-0 tabular-nums">
          {props.detail}
        </Text>
      ) : null}
      {props.close === false ? null : (
        <PopoverClose asChild>
          <IconButton size="sm" label="Close">
            <X />
          </IconButton>
        </PopoverClose>
      )}
    </div>
  );
}

/** A panel's line about itself, muted, wrapping. */
function PopoverText(props: { children: React.ReactNode }) {
  return (
    <Text size="control" tone="muted" wrap>
      {props.children}
    </Text>
  );
}

/**
 * A panel's own content between its line and its actions (a field, a list of rows, a meter),
 * set a step apart from the text above it, or level with the panel's padding when it comes first.
 */
function PopoverBody({
  children,
  ...props
}: {
  children: React.ReactNode;
  "aria-label"?: string;
  role?: string;
}) {
  return (
    <div
      data-slot="popover-body"
      className="mt-2 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 first:mt-0"
      {...props}
    >
      {children}
    </div>
  );
}

/** A panel's buttons, at its end on the right: quiet ones first, the action last. */
function PopoverActions(props: { children: React.ReactNode }) {
  return (
    <div data-slot="popover-actions" className="mt-2 flex items-center justify-end gap-1">
      {props.children}
    </div>
  );
}

/**
 * A picker's search: the popover's top row, a line under it. Pair with `kind="flush"`. Alone in its
 * popover it is a one-box find field with no line, and `end` holds its closer.
 */
const PickerSearch = React.forwardRef<
  HTMLInputElement,
  Omit<React.ComponentPropsWithoutRef<"input">, "className" | "type"> & {
    "aria-label": string;
    end?: React.ReactNode;
  }
>(({ end, ...props }, ref) => (
  <div data-slot="picker-search" className={pickerSearchRowClass}>
    <Search aria-hidden className="size-(--ui-icon) shrink-0 text-cream-muted" />
    <input ref={ref} type="text" className={pickerSearchInputClass} {...props} />
    {end}
  </div>
));
PickerSearch.displayName = "PickerSearch";

/** A picker's rows under its search, or a flush popover's list: 4.5px in, scrolling. */
const PickerList = React.forwardRef<
  HTMLDivElement,
  Omit<React.ComponentPropsWithoutRef<"div">, "className">
>((props, ref) => (
  <div
    ref={ref}
    data-slot="picker-list"
    className="flex min-h-0 flex-1 flex-col gap-px overflow-y-auto p-1"
    {...props}
  />
));
PickerList.displayName = "PickerList";

export {
  PickerList,
  PickerSearch,
  Popover,
  PopoverActions,
  PopoverAnchor,
  PopoverBody,
  PopoverClose,
  PopoverContent,
  PopoverHeader,
  PopoverText,
  PopoverTrigger,
};
