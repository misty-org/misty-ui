import type { ReactNode } from "react";
import { cn } from "../class_names";
import { renderIcon, type IconSource } from "./ActionBar";

/**
 * One group of facts in an inspector (when an item is, what it is about, where it belongs), closed
 * by a hairline from the next. Its content is `InspectorRow`s.
 */
export function InspectorSection({
  label,
  children,
  className,
}: {
  /** What the group is, for screen readers. */
  label?: string;
  children: ReactNode;
  /** Layout only. */
  className?: string;
}) {
  return (
    <div
      role={label ? "group" : undefined}
      aria-label={label}
      data-slot="inspector-section"
      className={cn(
        "flex min-w-0 flex-col border-b border-charcoal-border px-2 py-1.5 last:border-b-0",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * One fact of an item, edited where it stands: a small muted icon that says what it is, then the
 * fact itself, a quiet control with no label and no frame (an `Input` or `Textarea` in `quiet`, a
 * `TimeField`, a quiet `MenuTrigger`). Without an icon it keeps the room of one, so a second line
 * of the same fact starts under the first. Rows of a name and its value are a `PropertyList`.
 *
 * ```tsx
 * <InspectorSection label="When">
 *   <InspectorRow icon={Clock}><TimeField … /><TimeField … /></InspectorRow>
 *   <InspectorRow>{dateTrigger}</InspectorRow>
 * </InspectorSection>
 * ```
 */
export function InspectorRow({
  icon,
  children,
  className,
}: {
  icon?: IconSource;
  children: ReactNode;
  /** Layout only. */
  className?: string;
}) {
  return (
    <div
      data-slot="inspector-row"
      className={cn("flex min-h-7 min-w-0 items-start gap-0.5", className)}
    >
      <span
        aria-hidden="true"
        className="grid h-7 w-6 shrink-0 place-items-center text-cream-muted"
      >
        {icon ? renderIcon(icon, "size-(--ui-icon-compact)") : null}
      </span>
      <div className="flex min-h-7 min-w-0 flex-1 flex-wrap items-center">{children}</div>
    </div>
  );
}
