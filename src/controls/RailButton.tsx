import * as React from "react";
import { cn } from "../class_names";
import { Pressable, type PressableProps } from "./Pressable";

/**
 * One page in a rail of icons, such as the Projects page's views or the Library's apps: a large
 * glyph (31.5px) with its name written under it, as wide as the rail. It has no fill at rest; the
 * pointer washes it, and the open page (`current`) keeps the selected fill. The label is its
 * visible name, so it takes no tooltip. Put the rail's buttons in a `CustomizableBar` so the person
 * can reorder them. Only for a rail of pages. A toolbar's tool is IconButton, and a row in the
 * window's sidebar is NavRow.
 */
export const RailButton = React.forwardRef<
  HTMLButtonElement,
  Omit<PressableProps, "wash" | "selected" | "children"> & {
    /** The page's name, written under its icon. */
    label: string;
    /** The icon. */
    children: React.ReactNode;
    /** Whether this is the page open now. */
    current?: boolean;
  }
>(({ label, children, current, className, ...props }, ref) => (
  <Pressable
    ref={ref}
    wash="row"
    aria-current={current ? "page" : undefined}
    className={cn(
      "flex w-full flex-col items-center gap-1.5 rounded-md px-1 py-3 text-center text-cream-muted",
      className,
    )}
    {...props}
  >
    <span className="grid place-items-center [&_svg]:size-7">{children}</span>
    <span className="max-w-full text-caption leading-none">{label}</span>
  </Pressable>
));
RailButton.displayName = "RailButton";
