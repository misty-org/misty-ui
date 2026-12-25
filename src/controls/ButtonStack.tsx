import type { ReactNode } from "react";

import { cn } from "../class_names";

export type ButtonStackProps = {
  /** The buttons. Down a stack the primary one comes first; along a `row` it comes last. */
  children: ReactNode;
  /** Side by side in equal parts, such as Cancel and Continue under a form, wrapping when they don't fit. */
  row?: boolean;
  /** Layout only. */
  className?: string;
};

/**
 * The buttons that act for a whole page, card or form, in the middle under what they act on. Down
 * the stack they share one width, the widest a button gets, or the longest label's when that is
 * wider. A dialog's buttons go in its DialogFooter instead.
 *
 * ```tsx
 * <ButtonStack>
 *   <Button variant="primary" size="lg">Get started</Button>
 *   <Button size="lg">Sign in</Button>
 * </ButtonStack>
 * ```
 */
export function ButtonStack({ children, row = false, className }: ButtonStackProps) {
  return (
    <div
      data-slot="button-stack"
      className={cn(
        "mx-auto w-full gap-2",
        row
          ? "flex flex-wrap justify-center *:flex-1"
          : "grid min-w-fit max-w-(--ui-button-max) *:max-w-none",
        className,
      )}
    >
      {children}
    </div>
  );
}
