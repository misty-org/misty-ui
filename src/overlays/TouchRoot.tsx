import { Slot } from "@radix-ui/react-slot";
import * as React from "react";

import { createMover, prefersReducedMotion } from "../gestures/motion";
import { useControllable } from "../lib/controllable";

type TouchRootValue = { open: boolean; setOpen: (open: boolean) => void };

type RootProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  dir?: string;
  children?: React.ReactNode;
};

type TriggerProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean };

/**
 * The open state a menu or popover keeps on a touch screen, where it draws as a sheet rather than
 * Radix's popper: one root per kind (dropdown, popover), so a trigger finds its own.
 */
export function createTouchRoot(popup: "menu" | "dialog") {
  const Context = React.createContext<TouchRootValue | null>(null);

  function Root({ open, defaultOpen, onOpenChange, children }: RootProps) {
    const [isOpen, setOpen] = useControllable(open, defaultOpen ?? false, onOpenChange);
    const value = React.useMemo(() => ({ open: isOpen, setOpen }), [isOpen, setOpen]);
    return <Context.Provider value={value}>{children}</Context.Provider>;
  }

  const Trigger = React.forwardRef<HTMLButtonElement, TriggerProps>(
    ({ asChild, onClick, disabled, type, ...props }, ref) => {
      const root = React.useContext(Context);
      const open = root?.open ?? false;
      const Element: React.ElementType = asChild ? Slot : "button";
      return (
        <Element
          ref={ref}
          type={asChild ? type : (type ?? "button")}
          aria-haspopup={popup}
          aria-expanded={open}
          data-state={open ? "open" : "closed"}
          data-disabled={disabled ? "" : undefined}
          disabled={disabled}
          {...props}
          onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
            onClick?.(event);
            if (!event.defaultPrevented && !disabled) root?.setOpen(!open);
          }}
        />
      );
    },
  );
  Trigger.displayName = `Touch${popup}Trigger`;

  const Close = React.forwardRef<HTMLButtonElement, TriggerProps>(
    ({ asChild, onClick, type, ...props }, ref) => {
      const root = React.useContext(Context);
      const Element: React.ElementType = asChild ? Slot : "button";
      return (
        <Element
          ref={ref}
          type={asChild ? type : (type ?? "button")}
          {...props}
          onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
            onClick?.(event);
            if (!event.defaultPrevented) root?.setOpen(false);
          }}
        />
      );
    },
  );
  Close.displayName = `Touch${popup}Close`;

  return { Root, Trigger, Close, useRoot: () => React.useContext(Context) };
}

/** Hands one node to several refs: a component's own and the one it was given. */
export function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.RefObject<T | null>).current = node;
    }
  };
}

/**
 * Lifts what a long press held, as iOS does before its menu opens: it swells a touch and settles
 * back by springs on the compositor, then lets go of its transform. Reduced motion leaves it still.
 */
export function liftElement(element: HTMLElement | null): void {
  if (!element || prefersReducedMotion()) return;
  const mover = createMover(element);
  void mover
    .animate({ scale: 1.02 }, { spring: "snappy" })
    .then(() => mover.animate({ scale: 1 }, { spring: "snappy" }))
    .then(() => {
      element.style.transform = "";
      element.style.opacity = "";
    });
}
