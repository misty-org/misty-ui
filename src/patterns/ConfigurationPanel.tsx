import type { ReactNode } from "react";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { controlFrame } from "../controls/control_frame";
import { cn } from "../class_names";
import { Pressable } from "../controls/Pressable";
import { OptionSelect, type SelectOption } from "../controls/OptionSelect";
import { Text } from "../display/Text";
import { Separator } from "../layout/Separator";

/** A grouped set of configuration fields or drill-in links parted by a hairline separator. */
export function ConfigurationGroup({ children }: { children: ReactNode }) {
  return (
    <>
      <Separator />
      <div className="flex shrink-0 flex-col gap-0.5 py-2">{children}</div>
    </>
  );
}

interface RowProps {
  icon: LucideIcon;
  label: string;
  disabled?: boolean;
}

/** A drill-in configuration row with a leading icon, label, optional muted summary value, and chevron. */
export function ConfigurationLink({
  icon: Icon,
  label,
  value,
  onOpen,
  disabled,
}: RowProps & {
  value?: ReactNode;
  onOpen(): void;
}) {
  return (
    <Pressable
      wash="control"
      className="flex min-h-9 items-center gap-2 rounded-lg px-2"
      disabled={disabled}
      onClick={onOpen}
    >
      <Icon aria-hidden className="size-4 shrink-0 text-cream-muted" />
      <Text size="control" className="min-w-0 flex-1">
        {label}
      </Text>
      {value != null && (
        <Text size="meta" className="max-w-1/2" tone="muted">
          {value}
        </Text>
      )}
      <ChevronRight
        aria-hidden
        className="size-3.5 shrink-0 text-cream-muted"
      />
    </Pressable>
  );
}

/** A key-value configuration row: aligned OptionSelect when editable, plain muted text when read-only. */
export function ConfigurationField({
  icon: Icon,
  label,
  value,
  source,
  mark,
  options,
  onValueChange,
  disabled,
  action,
}: RowProps & {
  value: string;
  source?: string;
  mark?: ReactNode;
  options?: readonly SelectOption[];
  onValueChange?(value: string): void;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-9 items-center gap-2 px-2 py-0.5">
      <Icon aria-hidden className="size-4 shrink-0 text-cream-muted" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Text size="control" full>
          {label}
        </Text>
        {source && (
          <Text tone="muted" size="meta">
            {source}
          </Text>
        )}
      </div>
      {options && onValueChange ? (
        <OptionSelect
          aria-label={label}
          className={cn(
            controlFrame.md,
            "w-40 max-w-1/2 min-w-0 shrink-0 border-0 bg-control-hover px-2.5 text-control hover:bg-control-active",
          )}
          disabled={disabled}
          options={options}
          value={value}
          onValueChange={onValueChange}
        />
      ) : (
        <span className="flex min-h-8 max-w-3/5 items-center justify-end gap-1.5 px-1 text-right">
          {mark}
          <Text size="meta" tone="muted">
            {value}
          </Text>
        </span>
      )}
      {action}
    </div>
  );
}
