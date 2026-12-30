import { MenuBullet } from "./MenuBullet";
import { resolveOverlayAlign, useOverlaySide } from "./OverlaySide";
import { OutOfRow } from "../controls/RowContext";
import {
  MenuKindContext,
  menuCardClass,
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
import { createTouchRoot } from "./TouchRoot";
import { useTouch } from "../lib/FormFactor";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { ChevronRight } from "lucide-react";
import * as React from "react";

import { cn } from "../class_names";

const dropdownViewportClass =
  "max-h-[var(--radix-dropdown-menu-content-available-height)] max-w-[min(var(--menu-max-w,22rem),var(--radix-dropdown-menu-content-available-width))]";

/** `danger` paints the row red, for deleting. */
type MenuItemVariant = "default" | "danger";

const touchMenu = createTouchRoot("menu");

const DropdownMenu = ({
  modal = false,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Root>) =>
  useTouch() ? (
    <touchMenu.Root modal={modal} {...props} />
  ) : (
    <DropdownMenuPrimitive.Root modal={modal} {...props} />
  );
DropdownMenu.displayName = DropdownMenuPrimitive.Root.displayName;

const DropdownMenuTrigger = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Trigger>
>((props, ref) =>
  useTouch() ? (
    <touchMenu.Trigger ref={ref} {...props} />
  ) : (
    <DropdownMenuPrimitive.Trigger ref={ref} {...props} />
  ),
);
DropdownMenuTrigger.displayName = DropdownMenuPrimitive.Trigger.displayName;

const DropdownMenuSub = (props: React.ComponentProps<typeof DropdownMenuPrimitive.Sub>) =>
  useMenuKind() === "sheet" ? (
    <SheetMenuSub>{props.children}</SheetMenuSub>
  ) : (
    <DropdownMenuPrimitive.Sub {...props} />
  );
DropdownMenuSub.displayName = DropdownMenuPrimitive.Sub.displayName;

const DropdownMenuGroup = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Group>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Group>
>(({ asChild: _asChild, className, ...props }, ref) =>
  useMenuKind() === "sheet" ? (
    <SheetMenuGroup ref={ref} className={className} {...props} />
  ) : (
    <DropdownMenuPrimitive.Group
      ref={ref}
      asChild={_asChild}
      className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)] gap-0.5", className)}
      {...props}
    />
  ),
);
DropdownMenuGroup.displayName = DropdownMenuPrimitive.Group.displayName;

const DropdownMenuRadioGroup = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.RadioGroup>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioGroup>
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
    <DropdownMenuPrimitive.RadioGroup
      ref={ref}
      className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)] gap-0.5", className)}
      {...props}
    />
  ),
);
DropdownMenuRadioGroup.displayName =
  DropdownMenuPrimitive.RadioGroup.displayName;

const DropdownMenuSubTrigger = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubTrigger>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubTrigger> & {
    variant?: MenuItemVariant;
  }
>(({ className, children, variant = "default", ...props }, ref) =>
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
    <DropdownMenuPrimitive.SubTrigger
      ref={ref}
      data-slot="dropdown-menu-sub-trigger"
      data-variant={variant}
      className={cn(menuItemClass, className)}
      {...props}
    >
      {children}
      <ChevronRight className="ml-auto size-(--ui-icon-detail) text-cream-muted" />
    </DropdownMenuPrimitive.SubTrigger>
  ),
);
DropdownMenuSubTrigger.displayName =
  DropdownMenuPrimitive.SubTrigger.displayName;

const DropdownMenuSubContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubContent>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubContent>
>(({ className, children, ...props }, ref) =>
  useMenuKind() === "sheet" ? (
    <SheetMenuSubContent>{children}</SheetMenuSubContent>
  ) : (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.SubContent
      ref={ref}
      data-slot="dropdown-menu-sub-content"
      collisionPadding={8}
      className={cn(menuContentClass, dropdownViewportClass, className)}
      {...props}
    >
      <MenuKindContext.Provider value="dropdown">
        <OutOfRow>{children}</OutOfRow>
      </MenuKindContext.Provider>
    </DropdownMenuPrimitive.SubContent>
  </DropdownMenuPrimitive.Portal>
  ),
);
DropdownMenuSubContent.displayName =
  DropdownMenuPrimitive.SubContent.displayName;

const DropdownMenuContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content> & {
    width?: MenuWidth;
    /**
     * `list` (the default) is a menu of rows. `card` is a menu laid out as a card, 324px wide with
     * no padding of its own, for a header over its rows: the profile card (`ProfileCard`).
     */
    kind?: "list" | "card";
  }
>(
  (
    {
      className,
      align = "start",
      side,
      sideOffset = 4,
      width,
      kind = "list",
      children,
      ...props
    },
    ref,
  ) => {
    const placement = useOverlaySide();
    const resolvedSide = side ?? placement;
    const resolvedAlign = resolveOverlayAlign(resolvedSide, align);
    const touch = useTouch();
    const root = touchMenu.useRoot();
    if (touch) {
      return (
        <ActionSheet
          open={root?.open ?? false}
          onOpenChange={(open) => root?.setOpen(open)}
          label={props["aria-label"] ?? "Actions"}
          layout={kind}
        >
          {children}
        </ActionSheet>
      );
    }
    return (
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          ref={ref}
          data-slot="dropdown-menu-content"
          side={resolvedSide}
          sideOffset={sideOffset}
          align={resolvedAlign}
          collisionPadding={8}
          className={cn(
            kind === "card" ? menuCardClass : menuContentClass,
            dropdownViewportClass,
            kind === "card" ? null : width && menuWidthClass[width],
            className,
          )}
          {...props}
        >
          <MenuKindContext.Provider value="dropdown">
            <OutOfRow>{children}</OutOfRow>
          </MenuKindContext.Provider>
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    );
  },
);
DropdownMenuContent.displayName = DropdownMenuPrimitive.Content.displayName;

const DropdownMenuItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & {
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
    <DropdownMenuPrimitive.Item
      ref={ref}
      data-slot="dropdown-menu-item"
      data-variant={variant}
      className={cn(menuItemClass, className)}
      {...props}
    />
  ),
);
DropdownMenuItem.displayName = DropdownMenuPrimitive.Item.displayName;

const DropdownMenuCheckboxItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.CheckboxItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.CheckboxItem>
>(({ className, children, checked, ...props }, ref) =>
  useMenuKind() === "sheet" ? (
    <SheetMenuCheckboxItem
      ref={ref}
      className={className}
      checked={checked}
      {...(props as React.ComponentProps<typeof SheetMenuCheckboxItem>)}
    >
      {children}
    </SheetMenuCheckboxItem>
  ) : (
  <DropdownMenuPrimitive.CheckboxItem
    ref={ref}
    data-slot="dropdown-menu-checkbox-item"
    className={cn(menuIndicatorItemClass, className)}
    checked={checked}
    {...props}
  >
    {children}
    <span
      data-slot="dropdown-menu-checkbox-item-indicator"
      className={menuIndicatorClass}
    >
      <MenuBullet indicator={DropdownMenuPrimitive.ItemIndicator} />
    </span>
  </DropdownMenuPrimitive.CheckboxItem>
  ),
);
DropdownMenuCheckboxItem.displayName =
  DropdownMenuPrimitive.CheckboxItem.displayName;

const DropdownMenuRadioItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.RadioItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioItem>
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
  <DropdownMenuPrimitive.RadioItem
    ref={ref}
    data-slot="dropdown-menu-radio-item"
    className={cn(menuIndicatorItemClass, className)}
    {...props}
  >
    {children}
    <span
      data-slot="dropdown-menu-radio-item-indicator"
      className={menuIndicatorClass}
    >
      <MenuBullet indicator={DropdownMenuPrimitive.ItemIndicator} />
    </span>
  </DropdownMenuPrimitive.RadioItem>
  ),
);
DropdownMenuRadioItem.displayName = DropdownMenuPrimitive.RadioItem.displayName;

const DropdownMenuSeparator = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) =>
  useMenuKind() === "sheet" ? (
    <SheetMenuSeparator ref={ref} className={className} />
  ) : (
    <DropdownMenuPrimitive.Separator
      ref={ref}
      data-slot="dropdown-menu-separator"
      className={cn(menuSeparatorClass, className)}
      {...props}
    />
  ),
);
DropdownMenuSeparator.displayName = DropdownMenuPrimitive.Separator.displayName;

export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
};
export type { MenuItemVariant };
