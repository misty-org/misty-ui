import * as PopoverPrimitive from "@radix-ui/react-popover";
import * as React from "react";
import { cn } from "../class_names";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { MenuIconSlot, type MenuIcon } from "./MenuItem";
import { menuItemClass, menuLabelTextClass, menuListClass, popupSurfaceClass } from "./popup_styles";

type SuggestionListProps = React.ComponentPropsWithoutRef<"div"> & {
  /** Reveal keyboard selections without moving the composer or following the pointer. */
  followSelection?: boolean;
};

/**
 * The popup under a combobox field (composer mentions, search boxes). Focus stays in the field,
 * so rows are options highlighted by `selected` rather than focusable menu items.
 */
const SuggestionList = React.forwardRef<HTMLDivElement, SuggestionListProps>(
  ({ className, followSelection, children, ...props }, ref) => {
    const list = React.useRef<HTMLDivElement>(null);
    React.useImperativeHandle(ref, () => list.current!, []);
    React.useLayoutEffect(() => {
      const parent = list.current;
      if (!followSelection || !parent || parent.scrollHeight <= parent.clientHeight) return;
      const option = parent.querySelector('[role="option"][aria-selected="true"]');
      if (!option) return;
      const bounds = parent.getBoundingClientRect();
      const selected = option.getBoundingClientRect();
      if (selected.top < bounds.top) parent.scrollTop -= bounds.top - selected.top;
      else if (selected.bottom > bounds.bottom) parent.scrollTop += selected.bottom - bounds.bottom;
    }, [children, followSelection]);
    return (
      <div
        ref={list}
        role="listbox"
        data-slot="suggestion-list"
        className={cn("overflow-hidden", popupSurfaceClass, menuListClass, className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);
SuggestionList.displayName = "SuggestionList";

type SuggestionPopupProps = Omit<SuggestionListProps, "className"> & {
  /** Pixels between the field and the list. */
  sideOffset?: number;
  /** Where the box it lines up with sits in its positioned parent. The parent's own box by default. */
  anchorClassName?: string;
  /** Over a docked composer, in its `suggestions`: it wears the composer's own fill and corners. */
  composer?: boolean;
};

/**
 * A SuggestionList floating over its field, as wide as it. It opens above, or below where there is
 * more room, and leaves the panel it is in, so neither the panel nor the window can cut it off.
 * Render it, while there are suggestions, in the positioned element it belongs to.
 */
function SuggestionPopup({
  composer = false,
  sideOffset = composer ? 8 : 4,
  anchorClassName,
  ...props
}: SuggestionPopupProps) {
  return (
    <PopoverPrimitive.Root open>
      <PopoverPrimitive.Anchor
        aria-hidden
        className={cn("pointer-events-none absolute inset-0", anchorClassName)}
      />
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          asChild
          side="top"
          align="start"
          sideOffset={sideOffset}
          collisionPadding={8}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <SuggestionList
            {...props}
            role="listbox"
            data-slot="suggestion-list"
            className={cn(
              "layer-popover w-(--radix-popover-trigger-width) overflow-y-auto",
              "max-h-[min(--spacing(70),var(--radix-popover-content-available-height))]",
              "max-w-(--radix-popover-content-available-width)",
              composer && "rounded-xl bg-composer",
            )}
            onMouseDown={(event) => {
              // The field keeps the focus while a row is pressed.
              event.preventDefault();
              props.onMouseDown?.(event);
            }}
          />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

type SuggestionItemBaseProps = Omit<React.ComponentPropsWithoutRef<"div">, "role" | "children"> & {
  selected: boolean;
  ref?: React.Ref<HTMLDivElement>;
};

type SuggestionItemProps = SuggestionItemBaseProps & {
  /** Optional 18px icon (or avatar) the row starts with. */
  icon?: MenuIcon;
  /** The row's text, which fades at its end when the list is narrow. */
  label: React.ReactNode;
  /**
   * Muted text after the label, such as a kind, a role or a description. It takes at most half
   * the row and fades at its end.
   */
  detail?: React.ReactNode;
};

/**
 * One option in a SuggestionList: icon · label · detail, like a menu row.
 *
 * ```tsx
 * <SuggestionItem icon={FileText} label={file.name} detail="File" selected={index === active} />
 * ```
 */
function SuggestionItem({
  className,
  selected,
  onPointerDown,
  icon,
  label,
  detail,
  ref,
  ...props
}: SuggestionItemProps) {
  return (
    <div
      ref={ref}
      role="option"
      aria-selected={selected}
      data-slot="suggestion-item"
      className={cn(menuItemClass, "group/suggestion", selected && "bg-charcoal-hover", className)}
      onPointerDown={(event) => {
        event.preventDefault();
        onPointerDown?.(event);
      }}
      {...props}
    >
      {icon ? <MenuIconSlot icon={icon} /> : null}
      <OverflowFadeText className={menuLabelTextClass}>{label}</OverflowFadeText>
      {detail ? (
        <OverflowFadeText
          data-slot="suggestion-detail"
          className="ml-auto max-w-1/2 shrink pl-2 text-meta text-cream-muted"
        >
          {detail}
        </OverflowFadeText>
      ) : null}
    </div>
  );
}

export { SuggestionItem, SuggestionList, SuggestionPopup };
export type { SuggestionItemProps };
