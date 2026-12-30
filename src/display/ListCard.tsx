import * as React from "react";
import { cn } from "../class_names";
import { rowGroupShape } from "./row_shape";

/**
 * A short list of like rows on one RowGroup's fill and faint border, with no lines between them, such
 * as the engines to set up on first run. The rows are its `li` children, each holding a shared row
 * (`ListRow`), whose wash takes the card's curve. `className` is for layout.
 *
 * ```tsx
 * <ListCard aria-label="Engines" role="radiogroup">
 *   {engines.map((e) => <li key={e.id}><ListRow … /></li>)}
 * </ListCard>
 * ```
 */
export const ListCard = React.forwardRef<HTMLUListElement, React.HTMLAttributes<HTMLUListElement>>(
  ({ className, ...props }, ref) => (
    <ul
      ref={ref}
      data-slot="list-card"
      className={cn(
        "m-0 list-none overflow-hidden border border-edge-faint bg-row-hover",
        rowGroupShape,
        className,
      )}
      {...props}
    />
  ),
);
ListCard.displayName = "ListCard";
