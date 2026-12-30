"use client";

import { MenuBullet } from "../overlays/MenuBullet";
import { resolveOverlayAlign } from "../overlays/OverlaySide";
import * as SelectPrimitive from "@radix-ui/react-select";
import { ChevronDown, ChevronUp } from "lucide-react";
import * as React from "react";

import { OverflowFadeText } from "../layout/OverflowFadeText";
import { MenuChevron } from "../overlays/MenuChevron";
import { MenuIconSlot, type MenuIcon } from "../overlays/MenuItem";
import {
  menuIndicatorClass,
  menuIndicatorItemClass,
  menuItemExplainedClass,
  menuLabelTextClass,
  menuListClass,
  popupMotionClass,
  popupSurfaceClass,
} from "../overlays/popup_styles";
import { Tooltip } from "../overlays/Tooltip";
import { cn } from "../class_names";
import { controlFrame, fieldInset } from "./control_frame";
import { useTouch } from "../lib/FormFactor";
import { useControllable } from "../lib/controllable";
import { SheetRoot, SheetSurface } from "../overlays/SheetSurface";
import { PickerSearch } from "../overlays/Popover";

type Choice = { label: React.ReactNode; icon?: MenuIcon; disabled?: boolean };

type TouchSelectValue = {
  value: string;
  pick: (value: string) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  disabled?: boolean;
  choices: ReadonlyMap<string, Choice>;
  register: (value: string, choice: Choice) => void;
  unregister: (value: string) => void;
  query: string;
  setQuery: (query: string) => void;
};

const searchFrom = 8;

function nodeText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (React.isValidElement(node)) {
    return nodeText((node.props as { children?: React.ReactNode }).children);
  }
  return "";
}

const TouchSelectContext = React.createContext<TouchSelectValue | null>(null);
const CollectingContext = React.createContext(false);

function sameNode(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((one, index) => sameNode(one, b[index]));
  }
  if (!React.isValidElement(a) || !React.isValidElement(b)) return false;
  if (a.type !== b.type || a.key !== b.key) return false;
  const left = a.props as Record<string, unknown>;
  const right = b.props as Record<string, unknown>;
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  return [...keys].every((key) =>
    key === "children" ? sameNode(left[key], right[key]) : Object.is(left[key], right[key]),
  );
}

function sameChoice(a: Choice | undefined, b: Choice) {
  return (
    a !== undefined && a.disabled === b.disabled && a.icon === b.icon && sameNode(a.label, b.label)
  );
}

function TouchSelect({
  value,
  defaultValue,
  onValueChange,
  open,
  defaultOpen,
  onOpenChange,
  disabled,
  name,
  children,
}: React.ComponentProps<typeof SelectPrimitive.Root>) {
  const [current, setCurrent] = useControllable(value, defaultValue ?? "", onValueChange);
  const [isOpen, setOpen] = useControllable(open, defaultOpen ?? false, onOpenChange);
  const [choices, setChoices] = React.useState<ReadonlyMap<string, Choice>>(() => new Map());
  const [query, setQuery] = React.useState("");
  const [wasOpen, setWasOpen] = React.useState(isOpen);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) setQuery("");
  }
  const register = React.useCallback((key: string, choice: Choice) => {
    setChoices((prev) => {
      if (sameChoice(prev.get(key), choice)) return prev;
      const next = new Map(prev);
      next.set(key, choice);
      return next;
    });
  }, []);
  const unregister = React.useCallback((key: string) => {
    setChoices((prev) => {
      if (!prev.has(key)) return prev;
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
  }, []);
  const context = React.useMemo<TouchSelectValue>(
    () => ({
      value: current,
      pick: (next) => {
        setCurrent(next);
        setOpen(false);
      },
      open: isOpen,
      setOpen,
      disabled,
      choices,
      register,
      unregister,
      query,
      setQuery,
    }),
    [current, setCurrent, isOpen, setOpen, disabled, choices, register, unregister, query],
  );
  return (
    <TouchSelectContext.Provider value={context}>
      {children}
      {name ? <input type="hidden" name={name} value={current} /> : null}
    </TouchSelectContext.Provider>
  );
}

const Select = (props: React.ComponentProps<typeof SelectPrimitive.Root>) =>
  useTouch() ? <TouchSelect {...props} /> : <SelectPrimitive.Root {...props} />;
Select.displayName = SelectPrimitive.Root.displayName;

function ChoiceText({ choice }: { choice: Choice }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-1.5">
      <MenuIconSlot icon={choice.icon} />
      <OverflowFadeText className={menuLabelTextClass}>{choice.label}</OverflowFadeText>
    </span>
  );
}

const SelectValue = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Value>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Value>
>(({ placeholder, children, asChild: _asChild, ...props }, ref) => {
  const touch = React.useContext(TouchSelectContext);
  if (!touch) {
    return (
      <SelectPrimitive.Value ref={ref} placeholder={placeholder} asChild={_asChild} {...props}>
        {children}
      </SelectPrimitive.Value>
    );
  }
  const choice = touch.choices.get(touch.value);
  return (
    <span ref={ref} {...props}>
      {children ?? (choice ? <ChoiceText choice={choice} /> : placeholder)}
    </span>
  );
});
SelectValue.displayName = SelectPrimitive.Value.displayName;

export const selectFieldClass = cn(
  controlFrame.md,
  fieldInset.md,
  "flex w-full min-w-0 items-center justify-between gap-(--ui-control-gap) whitespace-nowrap border",
  "border-edge-faint bg-charcoal-card text-left text-control text-cream",
  "cursor-pointer transition-colors outline-none hover:border-charcoal-border hover:bg-control-hover",
  "focus-visible:border-charcoal-border-strong focus-visible:bg-control-hover",
  "data-[placeholder]:text-cream-muted disabled:cursor-not-allowed disabled:opacity-50",
  "aria-invalid:border-danger",
  "[&>span]:flex [&>span]:min-w-0 [&>span]:flex-1 [&>span]:items-center [&>span]:gap-(--ui-control-gap)",
  "[&>span]:overflow-hidden [&_svg]:pointer-events-none [&_svg]:shrink-0",
  "[&>svg.lucide:not([class*='size-'])]:size-(--ui-icon-compact)",
);

const SelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ className, children, asChild: _asChild, ...props }, ref) => {
  const touch = React.useContext(TouchSelectContext);
  if (touch) {
    const empty = !touch.choices.has(touch.value);
    return (
      <button
        ref={ref}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={touch.open}
        data-slot="select-trigger"
        data-state={touch.open ? "open" : "closed"}
        data-placeholder={empty ? "" : undefined}
        data-touch-hit=""
        className={cn(selectFieldClass, className)}
        {...props}
        disabled={touch.disabled || props.disabled}
        onClick={(event) => {
          props.onClick?.(event);
          if (!event.defaultPrevented && !touch.disabled && !props.disabled) touch.setOpen(true);
        }}
      >
        {children}
        <MenuChevron />
      </button>
    );
  }
  return (
    <SelectPrimitive.Trigger
      ref={ref}
      data-slot="select-trigger"
      className={cn(selectFieldClass, className)}
      asChild={_asChild}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <MenuChevron />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
});
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

const SelectScrollUpButton = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollUpButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollUpButton
    ref={ref}
    className={cn("flex cursor-default items-center justify-center py-0.5", className)}
    {...props}
  >
    <ChevronUp className="size-(--ui-icon-detail)" />
  </SelectPrimitive.ScrollUpButton>
));
SelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName;

const SelectScrollDownButton = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollDownButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollDownButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollDownButton
    ref={ref}
    className={cn("flex cursor-default items-center justify-center py-0.5", className)}
    {...props}
  >
    <ChevronDown className="size-(--ui-icon-detail)" />
  </SelectPrimitive.ScrollDownButton>
));
SelectScrollDownButton.displayName = SelectPrimitive.ScrollDownButton.displayName;

const SelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className, children, position = "popper", side, align, ...props }, ref) => {
  const touch = React.useContext(TouchSelectContext);
  if (touch) {
    const long = touch.choices.size > searchFrom;
    const label = props["aria-label"] ?? "Options";
    return (
      <>
        <CollectingContext.Provider value>{children}</CollectingContext.Provider>
        <SheetRoot open={touch.open} onOpenChange={touch.setOpen}>
          <SheetSurface
            label={label}
            detents={long ? [0.6, 1] : ["content"]}
            contentProps={{ "aria-describedby": undefined }}
          >
            {long ? (
              <div className="sticky top-0 z-(--stack-raised) shrink-0 bg-charcoal-card">
                <PickerSearch
                  aria-label={`Search ${label.toLowerCase()}`}
                  placeholder="Search"
                  value={touch.query}
                  onChange={(event) => touch.setQuery(event.target.value)}
                />
              </div>
            ) : null}
            <div
              ref={ref}
              role="listbox"
              data-slot="select-content"
              className={cn(menuListClass, "px-1 pb-1")}
            >
              {children}
            </div>
          </SheetSurface>
        </SheetRoot>
      </>
    );
  }
  return (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      data-slot="select-content"
      className={cn(
        "relative layer-popover max-h-[calc(100dvh-var(--spacing)*8)] min-w-32 overflow-x-hidden overflow-y-auto",
        popupSurfaceClass,
        popupMotionClass,
        position === "popper" && "max-h-[var(--radix-select-content-available-height)]",
        position === "popper" && "max-w-[var(--radix-select-content-available-width)]",
        position === "popper" && "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1",
        position === "popper" && "data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
        className,
      )}
      position={position}
      side={side}
      align={resolveOverlayAlign(side, align)}
      collisionPadding={8}
      {...props}
    >
      <SelectScrollUpButton />
      <SelectPrimitive.Viewport
        className={cn(
          menuListClass,
          position === "popper" && "w-full min-w-[var(--radix-select-trigger-width)]",
        )}
      >
        {children}
      </SelectPrimitive.Viewport>
      <SelectScrollDownButton />
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
  );
});
SelectContent.displayName = SelectPrimitive.Content.displayName;

type RadixSelectItemProps = Omit<
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>,
  "children" | "asChild"
> & {
  /** Why a disabled row can't be picked, shown in a tooltip while it is hovered. */
  reason?: string;
  ref?: React.Ref<HTMLDivElement>;
};

type SelectItemProps = RadixSelectItemProps & {
  /** The 18px icon, only when it tells the row apart (never one icon repeated down the list);
   * the trigger shows it too once picked. */
  icon?: MenuIcon;
  /** The row's text, which fades at its end when the list is narrow. */
  label: React.ReactNode;
};

/**
 * One choice in a Select: icon · label, with a radio bullet at the right edge while picked.
 *
 * ```tsx
 * <SelectItem value="grid" icon={LayoutGrid} label="Grid" />
 * ```
 */
function TouchSelectItem({
  touch,
  value,
  icon,
  label,
  disabled,
  className,
}: Pick<SelectItemProps, "value" | "icon" | "label" | "disabled" | "className"> & {
  touch: TouchSelectValue;
}) {
  const collecting = React.useContext(CollectingContext);
  const { register, unregister } = touch;
  React.useEffect(() => {
    if (collecting) register(value, { label, icon, disabled });
  });
  React.useEffect(() => {
    if (!collecting) return;
    return () => unregister(value);
  }, [collecting, value, unregister]);
  if (collecting) return null;
  const query = touch.choices.size > searchFrom ? touch.query.trim().toLowerCase() : "";
  if (query && !nodeText(label).toLowerCase().includes(query)) return null;
  const picked = touch.value === value;
  const pick = () => {
    if (!disabled) touch.pick(value);
  };
  return (
    <div
      role="option"
      aria-selected={picked}
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined}
      data-state={picked ? "checked" : "unchecked"}
      tabIndex={disabled ? undefined : 0}
      data-slot="select-item"
      data-touch-row=""
      className={cn(
        menuIndicatorItemClass,
        "active:bg-charcoal-hover",
        className,
      )}
      onClick={pick}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        pick();
      }}
    >
      <ChoiceText choice={{ label, icon }} />
      <span className={menuIndicatorClass}><MenuBullet checked={picked} /></span>
    </div>
  );
}

function SelectItem({ className, icon, label, reason, disabled, ref, ...props }: SelectItemProps) {
  const touch = React.useContext(TouchSelectContext);
  if (touch) {
    return (
      <TouchSelectItem
        touch={touch}
        value={props.value}
        icon={icon}
        label={label}
        disabled={disabled}
        className={className}
      />
    );
  }
  const explained = disabled && reason ? reason : undefined;
  const item = (
    <SelectPrimitive.Item
      ref={ref}
      data-slot="select-item"
      disabled={disabled}
      className={cn(menuIndicatorItemClass, explained && menuItemExplainedClass, className)}
      {...props}
    >
      <SelectPrimitive.ItemText asChild>
        <span className="flex min-w-0 flex-1 items-center gap-1.5">
          <MenuIconSlot icon={icon} />
          <OverflowFadeText className={menuLabelTextClass}>{label}</OverflowFadeText>
        </span>
      </SelectPrimitive.ItemText>
      <span className={menuIndicatorClass}>
        <MenuBullet indicator={SelectPrimitive.ItemIndicator} />
      </span>
    </SelectPrimitive.Item>
  );
  if (!explained) return item;
  return (
    <Tooltip content={explained} side="right">
      {item}
    </Tooltip>
  );
}

export { Select, SelectContent, SelectItem, SelectTrigger, SelectValue };
