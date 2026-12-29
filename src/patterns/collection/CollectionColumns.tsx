import type { ComponentProps } from "react";
import { cn } from "../../class_names";

/** A collection page: one scroller that fills its pane. */
export function CollectionPage({ className, children, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex h-full min-h-0 min-w-0 flex-col bg-charcoal-workspace text-cream",
        className,
      )}
      {...props}
    >
      <div className="misty-scrollbar-flush flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto px-(--ui-page-inset) pt-4 pb-5">
        {children}
      </div>
    </div>
  );
}
