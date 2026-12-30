import { MenuBullet } from "./MenuBullet";
import { Slot } from "@radix-ui/react-slot";
import { ChevronLeft, ChevronRight } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

import { cn } from "../class_names";
import { Button } from "../controls/Button";
import { useControllable } from "../lib/controllable";
import {
  MenuKindContext,
  menuIndicatorClass,
  menuIndicatorItemClass,
  menuItemClass,
  menuListClass,
  menuSeparatorClass,
} from "./popup_styles";
import { SheetRoot, SheetSurface } from "./SheetSurface";

type SheetPage = { id: string; title: React.ReactNode };

type ActionSheetValue = {
  close: () => void;
  push: (page: SheetPage) => void;
  pop: () => void;
  container: (id: string) => HTMLElement | null;
};

const ActionSheetContext = React.createContext<ActionSheetValue | null>(null);

const sheetRowClass = "active:bg-charcoal-hover";

export type ActionSheetProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** What the actions are for, such as "Chat actions": the sheet's accessible name. */
  label: string;
  /** `list` (the default) for rows of actions; `card` for a menu laid out as a card (the profile card). */
  layout?: "list" | "card";
  /** The quiet row at its foot that closes it. */
  cancelLabel?: string;
  /** The rows: MenuItem, MenuCheckItem, MenuRadioGroup, MenuSubmenu and MenuSeparator. */
  children?: React.ReactNode;
};

/**
 * A menu of actions rising from the bottom of a phone's screen, as iOS's action sheets do: the same
 * `MenuItem` rows a dropdown holds, each the touch row's height, the selection a radio bullet, and a
 * quiet Cancel across its foot. A `MenuSubmenu` opens as a page inside the sheet with a back row.
 * Picking a row closes it; dragging it down or a press on the scrim does too. On touch a
 * `DropdownMenu`, a `ContextMenu` and a row's actions already draw as this, so a feature uses it
 * directly only for actions with no desktop menu.
 */
function ActionSheet({
  open,
  defaultOpen,
  onOpenChange,
  label,
  layout = "list",
  cancelLabel = "Cancel",
  children,
}: ActionSheetProps) {
  const [isOpen, setOpen] = useControllable(open, defaultOpen ?? false, onOpenChange);
  const [stack, setStack] = React.useState<SheetPage[]>([]);
  const [containers, setContainers] = React.useState<Record<string, HTMLElement>>({});
  const refs = React.useRef(new Map<string, (node: HTMLElement | null) => void>());
  const [shown, setShown] = React.useState(isOpen);
  if (shown !== isOpen) {
    setShown(isOpen);
    if (isOpen) setStack([]);
  }
  const refFor = (id: string) => {
    let ref = refs.current.get(id);
    if (!ref) {
      ref = (node: HTMLElement | null) =>
        setContainers((current) => {
          if (node) return current[id] === node ? current : { ...current, [id]: node };
          if (!(id in current)) return current;
          const next = { ...current };
          delete next[id];
          return next;
        });
      refs.current.set(id, ref);
    }
    return ref;
  };
  const value = React.useMemo<ActionSheetValue>(
    () => ({
      close: () => setOpen(false),
      push: (page) =>
        setStack((current) =>
          current.some((one) => one.id === page.id) ? current : [...current, page],
        ),
      pop: () => setStack((current) => current.slice(0, -1)),
      container: (id) => containers[id] ?? null,
    }),
    [setOpen, containers],
  );
  const top = stack[stack.length - 1];
  return (
    <SheetRoot open={isOpen} onOpenChange={setOpen}>
      <SheetSurface label={label} contentProps={{ "aria-describedby": undefined }}>
        <ActionSheetContext.Provider value={value}>
          <MenuKindContext.Provider value="sheet">
            <div
              role="menu"
              aria-label={label}
              data-slot="action-sheet-page"
              hidden={top !== undefined}
              className={layout === "list" ? cn(menuListClass, "px-1") : undefined}
            >
              {children}
            </div>
            {stack.map((page, index) => (
              <div
                key={page.id}
                role="menu"
                data-slot="action-sheet-page"
                hidden={index !== stack.length - 1}
                className={cn(menuListClass, "px-1")}
              >
                <div
                  role="menuitem"
                  tabIndex={0}
                  data-slot="action-sheet-back"
                  data-touch-row=""
                  className={cn(menuItemClass, sheetRowClass, "text-cream-muted")}
                  onClick={value.pop}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      value.pop();
                    }
                  }}
                >
                  <ChevronLeft aria-hidden />
                  <span className="min-w-0 flex-1 font-medium text-cream">{page.title}</span>
                </div>
                <div ref={refFor(page.id)} className="contents" />
              </div>
            ))}
          </MenuKindContext.Provider>
        </ActionSheetContext.Provider>
        <div
          data-slot="action-sheet-cancel"
          className="sticky bottom-0 flex shrink-0 flex-col items-stretch bg-charcoal-card px-2 pt-1 pb-2"
        >
          <Button variant="quiet" size="lg" fill onClick={() => setOpen(false)}>
            {cancelLabel}
          </Button>
        </div>
      </SheetSurface>
    </SheetRoot>
  );
}

/** The action sheet a row is in, for rows that close it or open a page of it. */
function useActionSheet(): ActionSheetValue | null {
  return React.useContext(ActionSheetContext);
}

type SheetRowProps = Omit<React.HTMLAttributes<HTMLElement>, "onSelect"> & {
  onSelect?: (event: Event) => void;
  disabled?: boolean;
  variant?: "default" | "danger";
  asChild?: boolean;
  textValue?: string;
};

function selectEvent() {
  return new Event("menu.itemSelect", { cancelable: true });
}

function useRowPress(disabled: boolean | undefined, run: () => void) {
  return {
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      if (disabled || event.defaultPrevented) return;
      run();
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
      if (disabled || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      run();
    },
  };
}

function compose<E>(theirs: ((event: E) => void) | undefined, ours: (event: E) => void) {
  return (event: E) => {
    theirs?.(event);
    ours(event);
  };
}

const SheetMenuItem = React.forwardRef<HTMLDivElement, SheetRowProps>(
  (
    { onSelect, disabled, variant = "default", asChild, textValue: _textValue, className, onClick, onKeyDown, ...props },
    ref,
  ) => {
    const sheet = useActionSheet();
    const press = useRowPress(disabled, () => {
      const event = selectEvent();
      onSelect?.(event);
      if (!event.defaultPrevented) sheet?.close();
    });
    const Row: React.ElementType = asChild ? Slot : "div";
    return (
      <Row
        ref={ref}
        role="menuitem"
        tabIndex={disabled ? undefined : 0}
        aria-disabled={disabled || undefined}
        data-disabled={disabled ? "" : undefined}
        data-variant={variant}
        data-slot="action-sheet-item"
        data-touch-row=""
        className={cn(menuItemClass, sheetRowClass, className)}
        {...props}
        onClick={compose(onClick, press.onClick)}
        onKeyDown={compose(onKeyDown, press.onKeyDown)}
      />
    );
  },
);
SheetMenuItem.displayName = "SheetMenuItem";

type SheetCheckProps = Omit<SheetRowProps, "asChild"> & {
  checked?: boolean | "indeterminate";
  onCheckedChange?: (checked: boolean) => void;
};

const SheetMenuCheckboxItem = React.forwardRef<HTMLDivElement, SheetCheckProps>(
  (
    { checked, onCheckedChange, onSelect, disabled, textValue: _textValue, className, children, onClick, onKeyDown, ...props },
    ref,
  ) => {
    const sheet = useActionSheet();
    const on = checked === true;
    const press = useRowPress(disabled, () => {
      onCheckedChange?.(!on);
      const event = selectEvent();
      onSelect?.(event);
      if (!event.defaultPrevented) sheet?.close();
    });
    return (
      <div
        ref={ref}
        role="menuitemcheckbox"
        aria-checked={checked === "indeterminate" ? "mixed" : on}
        tabIndex={disabled ? undefined : 0}
        aria-disabled={disabled || undefined}
        data-disabled={disabled ? "" : undefined}
        data-state={on ? "checked" : "unchecked"}
        data-slot="action-sheet-check-item"
        data-touch-row=""
        className={cn(menuIndicatorItemClass, sheetRowClass, className)}
        {...props}
        onClick={compose(onClick, press.onClick)}
        onKeyDown={compose(onKeyDown, press.onKeyDown)}
      >
        {children}
        <span className={menuIndicatorClass}><MenuBullet checked={on} /></span>
      </div>
    );
  },
);
SheetMenuCheckboxItem.displayName = "SheetMenuCheckboxItem";

type RadioValue = { value?: string; onValueChange?: (value: string) => void };
const SheetRadioContext = React.createContext<RadioValue>({});

const SheetMenuRadioGroup = React.forwardRef<
  HTMLDivElement,
  Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> & RadioValue
>(({ value, onValueChange, className, ...props }, ref) => {
  const radio = React.useMemo(() => ({ value, onValueChange }), [value, onValueChange]);
  return (
    <SheetRadioContext.Provider value={radio}>
      <div ref={ref} role="group" className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)] gap-0.5", className)} {...props} />
    </SheetRadioContext.Provider>
  );
});
SheetMenuRadioGroup.displayName = "SheetMenuRadioGroup";

const SheetMenuRadioItem = React.forwardRef<
  HTMLDivElement,
  Omit<SheetRowProps, "asChild"> & { value: string }
>(({ value, onSelect, disabled, textValue: _textValue, className, children, onClick, onKeyDown, ...props }, ref) => {
  const sheet = useActionSheet();
  const radio = React.useContext(SheetRadioContext);
  const on = radio.value === value;
  const press = useRowPress(disabled, () => {
    radio.onValueChange?.(value);
    const event = selectEvent();
    onSelect?.(event);
    if (!event.defaultPrevented) sheet?.close();
  });
  return (
    <div
      ref={ref}
      role="menuitemradio"
      aria-checked={on}
      tabIndex={disabled ? undefined : 0}
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined}
      data-state={on ? "checked" : "unchecked"}
      data-slot="action-sheet-radio-item"
      data-touch-row=""
      className={cn(menuIndicatorItemClass, sheetRowClass, className)}
      {...props}
      onClick={compose(onClick, press.onClick)}
      onKeyDown={compose(onKeyDown, press.onKeyDown)}
    >
      {children}
      <span className={menuIndicatorClass}><MenuBullet checked={on} /></span>
    </div>
  );
});
SheetMenuRadioItem.displayName = "SheetMenuRadioItem";

const SheetMenuSeparator = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      role="separator"
      data-slot="action-sheet-separator"
      className={cn(menuSeparatorClass, className)}
      {...props}
    />
  ),
);
SheetMenuSeparator.displayName = "SheetMenuSeparator";

const SheetMenuGroup = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  (props, ref) => <div ref={ref} role="group" {...props} />,
);
SheetMenuGroup.displayName = "SheetMenuGroup";

const SheetSubContext = React.createContext<string | null>(null);

function SheetMenuSub({ children }: { children?: React.ReactNode }) {
  const id = React.useId();
  return <SheetSubContext.Provider value={id}>{children}</SheetSubContext.Provider>;
}

const SheetMenuSubTrigger = React.forwardRef<HTMLDivElement, Omit<SheetRowProps, "asChild" | "onSelect">>(
  ({ disabled, variant = "default", textValue: _textValue, className, children, onClick, onKeyDown, ...props }, ref) => {
    const sheet = useActionSheet();
    const id = React.useContext(SheetSubContext);
    const press = useRowPress(disabled, () => {
      if (id) sheet?.push({ id, title: children });
    });
    return (
      <div
        ref={ref}
        role="menuitem"
        aria-haspopup="menu"
        tabIndex={disabled ? undefined : 0}
        aria-disabled={disabled || undefined}
        data-disabled={disabled ? "" : undefined}
        data-variant={variant}
        data-slot="action-sheet-sub-trigger"
        data-touch-row=""
        className={cn(menuItemClass, sheetRowClass, className)}
        {...props}
        onClick={compose(onClick, press.onClick)}
        onKeyDown={compose(onKeyDown, press.onKeyDown)}
      >
        {children}
        <ChevronRight aria-hidden className="ml-auto text-cream-muted" />
      </div>
    );
  },
);
SheetMenuSubTrigger.displayName = "SheetMenuSubTrigger";

function SheetMenuSubContent({ children }: { children?: React.ReactNode; className?: string }) {
  const sheet = useActionSheet();
  const id = React.useContext(SheetSubContext);
  const target = id ? sheet?.container(id) : null;
  if (!target) return null;
  return createPortal(<>{children}</>, target);
}

export {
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
  useActionSheet,
};
