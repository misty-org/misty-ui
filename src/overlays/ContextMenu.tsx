"use client";

import { MenuBullet } from "./MenuBullet";
import {
  MenuKindContext,
  menuContentClass,
  menuIndicatorClass,
  menuIndicatorItemClass,
  menuItemClass,
  menuSeparatorClass,
  menuWidthClass,
  type MenuWidth,
  useMenuKind,
} from "./popup_styles";
import {
  ActionSheet,
  SheetMenuCheckboxItem,
  SheetMenuGroup,
  SheetMenuItem,
  SheetMenuRadioGroup,
  SheetMenuRadioItem,
  SheetMenuSeparator,
  SheetMenuSub,
  SheetMenuSubContent,
  SheetMenuSubTrigger,
} from "./ActionSheet";
import { createTouchRoot, liftElement, mergeRefs } from "./TouchRoot";
import { haptic } from "../gestures/haptics";
import { useLongPress } from "../gestures/recognizers";
import { useTouch } from "../lib/FormFactor";
import { Slot } from "@radix-ui/react-slot";
import { OutOfRow } from "../controls/RowContext";
import { Button } from "../controls/Button";
import type { MenuItemVariant } from "./DropdownMenu";

import * as ContextMenuPrimitive from "@radix-ui/react-context-menu";
import { ChevronRight } from "lucide-react";
import * as React from "react";

import { cn } from "../class_names";

const contextViewportClass =
  "max-h-[var(--radix-context-menu-content-available-height)] max-w-[min(var(--menu-max-w,22rem),var(--radix-context-menu-content-available-width))]";

const touchContext = createTouchRoot("menu");

type TouchContextLabel = {
  label?: string;
  setLabel: (label: string | undefined) => void;
};
const TouchContextLabelContext = React.createContext<TouchContextLabel | null>(null);

function TouchContextRoot({
  onOpenChange,
  children,
}: {
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}) {
  const [label, setLabel] = React.useState<string | undefined>(undefined);
  const value = React.useMemo(() => ({ label, setLabel }), [label]);
  return (
    <TouchContextLabelContext.Provider value={value}>
      <touchContext.Root onOpenChange={onOpenChange}>{children}</touchContext.Root>
    </TouchContextLabelContext.Provider>
  );
}

const ContextMenu = (props: React.ComponentProps<typeof ContextMenuPrimitive.Root>) =>
  useTouch() ? (
    <TouchContextRoot onOpenChange={props.onOpenChange}>{props.children}</TouchContextRoot>
  ) : (
    <ContextMenuPrimitive.Root {...props} />
  );
ContextMenu.displayName = ContextMenuPrimitive.Root.displayName;

const TouchContextTrigger = React.forwardRef<
  HTMLSpanElement,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Trigger>
>(({ asChild, disabled, onKeyDown, ...props }, ref) => {
  const root = touchContext.useRoot();
  const label = React.useContext(TouchContextLabelContext)?.label ?? "Actions";
  const own = React.useRef<HTMLSpanElement | null>(null);
  useLongPress(own, {
    enabled: !disabled,
    prepare: "lift",
    onLongPress: () => {
      liftElement(own.current);
      haptic("lift");
      root?.setOpen(true);
    },
  });
  const Element: React.ElementType = asChild ? Slot : "span";
  return (
    <>
      <Element
        ref={mergeRefs(own, ref)}
        data-state={root?.open ? "open" : "closed"}
        data-disabled={disabled ? "" : undefined}
        {...props}
        onKeyDown={(event: React.KeyboardEvent<HTMLSpanElement>) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || disabled) return;
          if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
          event.preventDefault();
          root?.setOpen(true);
        }}
      />
      {disabled ? null : (
        <span data-slot="context-menu-actions" className="sr-only">
          <Button
            variant="quiet"
            size="sm"
            aria-haspopup="menu"
            aria-expanded={root?.open ?? false}
            onClick={() => root?.setOpen(true)}
          >
            {label}
          </Button>
        </span>
      )}
    </>
  );
});
TouchContextTrigger.displayName = "TouchContextTrigger";

const ContextMenuTrigger = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Trigger>
>((props, ref) =>
  useTouch() ? (
    <TouchContextTrigger ref={ref} {...props} />
  ) : (
    <ContextMenuPrimitive.Trigger ref={ref} {...props} />
  ),
);
ContextMenuTrigger.displayName = ContextMenuPrimitive.Trigger.displayName;

const ContextMenuSub = (props: React.ComponentProps<typeof ContextMenuPrimitive.Sub>) =>
  useMenuKind() === "sheet" ? (
    <SheetMenuSub>{props.children}</SheetMenuSub>
  ) : (
    <ContextMenuPrimitive.Sub {...props} />
  );
ContextMenuSub.displayName = ContextMenuPrimitive.Sub.displayName;

const ContextMenuGroup = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.Group>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Group>
>(({ asChild, className, ...props }, ref) =>
  useMenuKind() === "sheet" ? (
    <SheetMenuGroup ref={ref} className={className} {...props} />
  ) : (
    <ContextMenuPrimitive.Group
      ref={ref}
      asChild={asChild}
      className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)] gap-0.5", className)}
      {...props}
    />
  ),
);
ContextMenuGroup.displayName = ContextMenuPrimitive.Group.displayName;

const ContextMenuRadioGroup = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.RadioGroup>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.RadioGroup>
>(({ className, ...props }, ref) =>
  useMenuKind() === "sheet" ? (
    <SheetMenuRadioGroup
      ref={ref}
      value={props.value}
      onValueChange={props.onValueChange}
      className={className}
      aria-label={props["aria-label"]}
    >
      {props.children}
    </SheetMenuRadioGroup>
  ) : (
    <ContextMenuPrimitive.RadioGroup
      ref={ref}
      className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)] gap-0.5", className)}
      {...props}
    />
  ),
);
ContextMenuRadioGroup.displayName = ContextMenuPrimitive.RadioGroup.displayName;

const ContextMenuSubTrigger = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.SubTrigger>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.SubTrigger> & {
    variant?: MenuItemVariant;
  }
>(({ className, variant = "default", children, ...props }, ref) =>
  useMenuKind() === "sheet" ? (
    <SheetMenuSubTrigger
      ref={ref}
      variant={variant}
      disabled={props.disabled}
      className={className}
    >
      {children}
    </SheetMenuSubTrigger>
  ) : (
    <ContextMenuPrimitive.SubTrigger
      ref={ref}
      data-slot="context-menu-sub-trigger"
      data-variant={variant}
      className={cn(menuItemClass, className)}
      {...props}
    >
      {children}
      <ChevronRight className="ml-auto size-(--ui-icon-detail) text-cream-muted" />
    </ContextMenuPrimitive.SubTrigger>
  ),
);
ContextMenuSubTrigger.displayName = ContextMenuPrimitive.SubTrigger.displayName;

const ContextMenuSubContent = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.SubContent>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.SubContent>
>(({ className, children, ...props }, ref) =>
  useMenuKind() === "sheet" ? (
    <SheetMenuSubContent>{children}</SheetMenuSubContent>
  ) : (
    <ContextMenuPrimitive.Portal>
      <ContextMenuPrimitive.SubContent
        ref={ref}
        data-slot="context-menu-sub-content"
        collisionPadding={8}
        className={cn(menuContentClass, contextViewportClass, className)}
        {...props}
      >
        <MenuKindContext.Provider value="context">
          <OutOfRow>{children}</OutOfRow>
        </MenuKindContext.Provider>
      </ContextMenuPrimitive.SubContent>
    </ContextMenuPrimitive.Portal>
  ),
);
ContextMenuSubContent.displayName = ContextMenuPrimitive.SubContent.displayName;

const ContextMenuContent = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Content> & {
    width?: MenuWidth;
  }
>(({ className, width, children, collisionPadding = 8, ...props }, ref) => {
  const touch = useTouch();
  const root = touchContext.useRoot();
  const labels = React.useContext(TouchContextLabelContext);
  const label = props["aria-label"];
  React.useLayoutEffect(() => {
    if (touch) labels?.setLabel(label);
  }, [touch, labels?.setLabel, label]);
  if (touch) {
    return (
      <ActionSheet
        open={root?.open ?? false}
        onOpenChange={(open) => root?.setOpen(open)}
        label={props["aria-label"] ?? "Actions"}
      >
        {children}
      </ActionSheet>
    );
  }
  return (
    <ContextMenuPrimitive.Portal>
      <ContextMenuPrimitive.Content
        ref={ref}
        data-slot="context-menu-content"
        collisionPadding={collisionPadding}
        className={cn(
          menuContentClass,
          contextViewportClass,
          width && menuWidthClass[width],
          className,
        )}
        {...props}
      >
        <MenuKindContext.Provider value="context">
          <OutOfRow>{children}</OutOfRow>
        </MenuKindContext.Provider>
      </ContextMenuPrimitive.Content>
    </ContextMenuPrimitive.Portal>
  );
});
ContextMenuContent.displayName = ContextMenuPrimitive.Content.displayName;

const ContextMenuItem = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Item> & {
    variant?: MenuItemVariant;
  }
>(({ className, variant = "default", ...props }, ref) =>
  useMenuKind() === "sheet" ? (
    <SheetMenuItem
      ref={ref}
      variant={variant}
      className={className}
      {...(props as React.ComponentProps<typeof SheetMenuItem>)}
    />
  ) : (
    <ContextMenuPrimitive.Item
      ref={ref}
      data-slot="context-menu-item"
      data-variant={variant}
      className={cn(menuItemClass, className)}
      {...props}
    />
  ),
);
ContextMenuItem.displayName = ContextMenuPrimitive.Item.displayName;

const ContextMenuCheckboxItem = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.CheckboxItem>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.CheckboxItem>
>(({ className, children, ...props }, ref) =>
  useMenuKind() === "sheet" ? (
    <SheetMenuCheckboxItem
      ref={ref}
      className={className}
      {...(props as React.ComponentProps<typeof SheetMenuCheckboxItem>)}
    >
      {children}
    </SheetMenuCheckboxItem>
  ) : (
    <ContextMenuPrimitive.CheckboxItem
      ref={ref}
      data-slot="context-menu-checkbox-item"
      className={cn(menuIndicatorItemClass, className)}
      {...props}
    >
      {children}
      <span className={menuIndicatorClass}>
        <MenuBullet indicator={ContextMenuPrimitive.ItemIndicator} />
      </span>
    </ContextMenuPrimitive.CheckboxItem>
  ),
);
ContextMenuCheckboxItem.displayName = ContextMenuPrimitive.CheckboxItem.displayName;

const ContextMenuRadioItem = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.RadioItem>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.RadioItem>
>(({ className, children, ...props }, ref) =>
  useMenuKind() === "sheet" ? (
    <SheetMenuRadioItem
      ref={ref}
      className={className}
      {...(props as React.ComponentProps<typeof SheetMenuRadioItem>)}
    >
      {children}
    </SheetMenuRadioItem>
  ) : (
    <ContextMenuPrimitive.RadioItem
      ref={ref}
      data-slot="context-menu-radio-item"
      className={cn(menuIndicatorItemClass, className)}
      {...props}
    >
      {children}
      <span className={menuIndicatorClass}>
        <MenuBullet indicator={ContextMenuPrimitive.ItemIndicator} />
      </span>
    </ContextMenuPrimitive.RadioItem>
  ),
);
ContextMenuRadioItem.displayName = ContextMenuPrimitive.RadioItem.displayName;

const ContextMenuSeparator = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Separator>
>(({ className, ...props }, ref) =>
  useMenuKind() === "sheet" ? (
    <SheetMenuSeparator ref={ref} className={className} />
  ) : (
    <ContextMenuPrimitive.Separator
      ref={ref}
      data-slot="context-menu-separator"
      className={cn(menuSeparatorClass, className)}
      {...props}
    />
  ),
);
ContextMenuSeparator.displayName = ContextMenuPrimitive.Separator.displayName;

export {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
};
