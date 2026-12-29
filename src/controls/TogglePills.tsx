import { cn } from "../class_names";
import { controlFrame } from "./control_frame";

export type TogglePillOption = {
  value: string;
  label: string;
};

/**
 * A wrap of compact multi-select toggle buttons, as Linear's Display popover shows which
 * properties appear on rows and cards. Active pills sit on the control fill with bright text;
 * inactive ones stay quiet on a hairline edge. Only for toggling several display options in a
 * compact panel; mutually exclusive choices use `ChoiceGroup`.
 *
 * ```tsx
 * <TogglePills label="Display properties" options={props} selected={shown} onToggle={toggle} />
 * ```
 */
export function TogglePills({
  label,
  options,
  selected,
  onToggle,
  bare,
  className,
}: {
  label: string;
  options: ReadonlyArray<TogglePillOption>;
  selected: ReadonlyArray<string>;
  onToggle(value: string, next: boolean): void;
  /** Highlight selected values only, with no outlines around the other options. */
  bare?: boolean;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="toggle-pills"
      className={cn("flex flex-wrap gap-1.5", className)}
    >
      {options.map((option) => {
        const active = selected.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onToggle(option.value, !active)}
            className={cn(
              "inline-flex items-center px-2 text-caption outline-none transition-colors",
              controlFrame.sm,
              "cursor-pointer",
              active
                ? "bg-control-active font-medium text-cream-bright hover:bg-control-hover focus-visible:bg-control-hover"
                : bare
                  ? "bg-transparent text-cream-muted hover:bg-control-hover hover:text-cream focus-visible:bg-control-hover"
                  : "bg-row-hover text-cream-muted hover:bg-control-hover hover:text-cream focus-visible:bg-control-hover",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
