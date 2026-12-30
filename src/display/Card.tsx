import * as React from "react";

import { cn } from "../class_names";

/**
 * A bordered surface for a tile in the collection grid. Rows that belong together (a settings
 * section, an invitation's people) are a RowGroup instead, and panes are flat, never cards.
 */
const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, size = "default", ...props }, ref) => (
    <div
      ref={ref}
      data-slot="card"
      data-size={size}
      className={cn(
        "group/card flex flex-col gap-4 overflow-hidden rounded-(--ui-card-radius) border border-edge-faint",
        "bg-charcoal-card p-4 text-body text-cream shadow-none data-[size=sm]:gap-3 data-[size=sm]:p-3",
        "has-[>img:first-child]:pt-0 *:[img:first-child]:rounded-t-(--ui-card-radius) *:[img:last-child]:rounded-b-(--ui-card-radius)",
        className,
      )}
      {...props}
    />
  ),
);
Card.displayName = "Card";

export { Card };

type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  size?: "default" | "sm";
};
