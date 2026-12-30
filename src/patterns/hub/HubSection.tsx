import type { ReactNode } from "react";
import { cn } from "../../class_names";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { Text } from "../../display/Text";
import { SectionHeading } from "../../layout/SectionHeading";

export interface HubSectionProps {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Grouped section inside a Hub list, sharing the standard `SectionHeading` label rhythm
 * used by `RowGroupSection` and `SettingsSection` across Misty.
 */
export function HubSection({ title, description, action, children, className }: HubSectionProps) {
  return (
    <section className={cn("grid min-w-0 gap-1.5", className)}>
      <div className="flex min-w-0 items-center justify-between gap-2">
        <div className="grid min-w-0 flex-1 gap-0.5">
          <SectionHeading kind="label" as="h3" title={title} />
          {description ? (
            <Text size="meta" tone="muted" wrap className="px-0.5">
              {description}
            </Text>
          ) : null}
        </div>
        {action ? <div className="flex shrink-0 items-center">{action}</div> : null}
      </div>
      <div className="grid min-w-0 gap-1.5">{children}</div>
    </section>
  );
}

export interface HubFilterChipsProps<T extends string> {
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
}

/**
 * Borderless horizontal filter row delegating directly to `ChoiceGroup` (`track="bare"`)
 * so Hub filters share the exact height, spacing, radius, and keyboard navigation of Misty.
 */
export function HubFilterChips<T extends string>({
  options,
  value,
  onChange,
  ariaLabel = "Filter",
  className,
}: HubFilterChipsProps<T>) {
  return (
    <ChoiceGroup
      label={ariaLabel}
      value={value}
      onChange={onChange}
      options={options}
      track="bare"
      className={cn("max-w-full overflow-x-auto", className)}
    />
  );
}
