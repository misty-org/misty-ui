import * as React from "react";
import { cn } from "../../class_names";

/**
 * A status group of tasks: its `SectionHeading` (`kind="label"`) over its `TaskRow`s on one faint
 * fill, as every group of rows is (14px corners, 4.5px in, no edge and no line between rows). A
 * folded group is only its heading, so a closed list reads as a column of quiet labels.
 *
 * ```tsx
 * <TaskGroupCard header={<SectionHeading kind="label" title="In progress" count={2} />} open>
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
  header: React.ReactNode;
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
      className={cn("grid min-w-0 gap-1.5", className)}
    >
      {header}
      {hasBody ? (
        <div
          data-slot="row-group"
          className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-0.5 rounded-xl bg-row-hover p-1"
        >
          {children}
        </div>
      ) : null}
    </section>
  );
}
