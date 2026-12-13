import { SidewaysScroll } from "../layout/SidewaysScroll";
import { X } from "lucide-react";
import * as React from "react";
import { cn } from "../class_names";
import { IconButton } from "../controls/IconButton";
import { Button } from "../controls/Button";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../overlays/DropdownMenu";
import { MenuRadioGroup, MenuRadioItem } from "../overlays/MenuItem";

/**
 * The filters narrowing a list, as Kaneo's and Linear's bars show them, in a row of their own under
 * the page's toolbar while any is on: one `FilterChip` each, then the caller's add button, then
 * Clear all at the far end. It scrolls sideways rather than wrap. Only for filters already set:
 * picking what to filter is the toolbar's filter button.
 */
export function FilterBar({
  label = "Filters",
  onClear,
  children,
}: {
  label?: string;
  onClear(): void;
  children: React.ReactNode;
}) {
  return (
    <div
      role="toolbar"
      aria-label={label}
      data-slot="filter-bar"
      className="flex min-w-0 shrink-0 items-center gap-2 border-b border-charcoal-border px-3 py-1.5"
    >
      <SidewaysScroll fade className="flex min-w-0 flex-1 items-center gap-1.5">
        {children}
      </SidewaysScroll>
      <Button variant="quiet" size="sm" onClick={onClear}>
        Clear all
      </Button>
    </div>
  );
}

export type FilterOperator = { value: string; label: string };

/**
 * One filter in a `FilterBar`, as one joined control: what it filters (its glyph and name), how
 * (`operator`, a menu of `operators` such as "is", "is not", "is any of"), its value (a button the
 * caller hangs its picker on with `picker`, so pressing it reopens that subject's choices), and × to
 * take it off.
 */
export function FilterChip({
  icon,
  subject,
  operator,
  operators,
  onOperator,
  value,
  picker,
  onRemove,
}: {
  icon?: React.ReactNode;
  subject: string;
  operator: string;
  operators: ReadonlyArray<FilterOperator>;
  onOperator(value: string): void;
  value: React.ReactNode;
  picker?(trigger: React.ReactElement): React.ReactNode;
  onRemove(): void;
}) {
  const segment = "flex h-6 min-w-0 shrink-0 items-center gap-1 px-1.5 text-caption outline-none transition-colors";
  const shown = operators.find((item) => item.value === operator)?.label ?? operator;
  return (
    <span
      data-slot="filter-chip"
      className="flex shrink-0 items-center overflow-hidden rounded-md bg-row-hover hairline-outline outline-charcoal-border text-cream"
    >
      <span className={cn(segment, "text-cream-muted")}>
        {icon}
        <span className="whitespace-nowrap">{subject}</span>
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className={cn(segment, "text-cream-muted hover:bg-control-hover data-[state=open]:bg-control-active")}>
            {shown}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <MenuRadioGroup value={operator} onValueChange={onOperator}>
            {operators.map((item) => (
              <MenuRadioItem key={item.value} value={item.value} label={item.label} />
            ))}
          </MenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {picker ? (
        picker(
          <FilterValueButton className={cn(segment, "max-w-48 hover:bg-control-hover data-[state=open]:bg-control-active")}>
            <OverflowFadeText>{value}</OverflowFadeText>
          </FilterValueButton>,
        )
      ) : (
        <span className={cn(segment, "max-w-48")}>
          <OverflowFadeText>{value}</OverflowFadeText>
        </span>
      )}
      <IconButton size="sm" label={`Remove ${subject} filter`} onClick={onRemove}>
        <X />
      </IconButton>
    </span>
  );
}

const FilterValueButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  (props, ref) => <button ref={ref} type="button" {...props} />,
);
FilterValueButton.displayName = "FilterValueButton";
