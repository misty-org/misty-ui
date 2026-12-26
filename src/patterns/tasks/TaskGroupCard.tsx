import * as React from "react";
import { cn } from "../../class_names";
import { Surface } from "../../display/Surface";

/**
 * A status group of tasks, as Linear's: its `SectionHeading` on one faint band, which stays at the
 * top of the list while the group scrolls under it, over its `TaskRow`s straight on the page. A
 * folded group is only its band.
 *
 * ```tsx
 * <TaskGroupCard header={<SectionHeading title="In progress" count={2} />} open>
 *   <TaskRow … />
 * </TaskGroupCard>
 * ```
 */
export function TaskGroupCard({
  header,
  open = true,
  children,
  className,
  ...rest
}: {
  /** Left out over a list that isn't grouped. */
  header?: React.ReactNode;
  /** Whether the rows under the heading are shown. */
  open?: boolean;
  children?: React.ReactNode;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, "children" | "className">) {
  const hasBody = open && React.Children.count(children) > 0;
  return (
    <section
      {...rest}
      data-slot="task-group-card"
      className={cn("grid min-w-0 gap-0.5", className)}
    >
      {header ? (
        <div className="sticky top-0 z-(--stack-float) rounded-md bg-charcoal-bg">
          <Surface tone="faint" radius="md">
            {header}
          </Surface>
        </div>
      ) : null}
      {hasBody ? (
        <div data-slot="row-group" className="grid min-w-0 grid-cols-[minmax(0,1fr)]">
          {children}
        </div>
      ) : null}
    </section>
  );
}
