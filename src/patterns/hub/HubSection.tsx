import type { ReactNode } from "react";
import { cn } from "../../class_names";
import { Text } from "../../display/Text";

export interface HubSectionProps {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Clean grouped section inside a Hub registry list (used in the global Installed
 * view across Extensions, Connectors, Skills, and MCP, and in Connectors sub-groups).
 */
export function HubSection({ title, description, action, children, className }: HubSectionProps) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2 px-0.5 pt-1">
        <div className="min-w-0">
          <Text as="h3" size="caption" weight="semibold" tone="muted" className="uppercase tracking-wide">
            {title}
          </Text>
          {description ? (
            <Text size="caption" tone="muted" className="mt-0.5">
              {description}
            </Text>
          ) : null}
        </div>
        {action}
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">{children}</div>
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
 * Borderless horizontal filter row with no outer container track — only the
 * selected chip receives the active wash, matching DESIGN.md.
 */
export function HubFilterChips<T extends string>({
  options,
  value,
  onChange,
  ariaLabel = "Filter",
  className,
}: HubFilterChipsProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn("flex min-w-0 items-center gap-0.5 overflow-x-auto", className)}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "h-7 shrink-0 cursor-pointer whitespace-nowrap rounded-md px-2.5 text-caption font-medium outline-none transition-colors",
              "focus-visible:bg-control-hover focus-visible:text-cream",
              active
                ? "bg-control-active text-cream-bright"
                : "text-cream-muted hover:bg-control-hover hover:text-cream",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
