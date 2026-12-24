import { Minus, Plus } from "lucide-react";
import * as React from "react";
import { cn } from "../class_names";
import { controlFrame } from "./control_frame";
import { IconButton } from "./IconButton";
import { Text } from "../display/Text";

export interface StepperProps {
  /** Accessible label describing the numeric value (e.g. "Interval count"). */
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Optional unit displayed beside the number (e.g. "minutes", "hours"). */
  unit?: string;
  /** Custom formatter for the displayed value. */
  formatValue?: (value: number) => string;
  /** Control height matching adjacent fields and buttons. Defaults to "md". */
  size?: "sm" | "md";
  disabled?: boolean;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  className?: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * A numeric stepper control with decrement and increment buttons sharing the standard control
 * frame height. Supports keyboard ArrowUp, ArrowDown, Home, and End navigation.
 *
 * ```tsx
 * <Stepper label="Repeat every" value={every} min={1} max={60} unit="minutes" onChange={setEvery} />
 * ```
 */
export function Stepper({
  label,
  value,
  onChange,
  min = 1,
  max = 999,
  step = 1,
  unit,
  formatValue,
  size = "md",
  disabled = false,
  id,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  className,
}: StepperProps) {
  const stepTo = (next: number) => {
    const clamped = clamp(next, min, max);
    if (clamped !== value) onChange(clamped);
  };

  const display = formatValue ? formatValue(value) : unit ? `${value} ${unit}` : String(value);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (event.key === "ArrowUp" || event.key === "ArrowRight") {
      event.preventDefault();
      stepTo(value + step);
    } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
      event.preventDefault();
      stepTo(value - step);
    } else if (event.key === "Home") {
      event.preventDefault();
      stepTo(min);
    } else if (event.key === "End") {
      event.preventDefault();
      stepTo(max);
    }
  };

  return (
    <div
      id={id}
      role="spinbutton"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={display}
      aria-describedby={ariaDescribedBy}
      aria-invalid={ariaInvalid}
      aria-disabled={disabled || undefined}
      data-slot="stepper"
      onKeyDown={handleKeyDown}
      className={cn(
        controlFrame[size],
        "inline-flex w-fit items-center gap-1 border border-charcoal-border-strong bg-charcoal-card px-1",
        "transition-colors hover:border-charcoal-active focus-visible:border-cream-muted",
        disabled && "pointer-events-none opacity-50",
        className,
      )}
    >
      <IconButton
        size="sm"
        variant="quiet"
        label={`Decrease ${label}`}
        disabled={disabled || value <= min}
        onClick={() => stepTo(value - step)}
      >
        <Minus />
      </IconButton>
      <Text
        bare
        size={size === "sm" ? "caption" : "control"}
        weight="medium"
        tone="bright"
        className="min-w-10 px-1.5 text-center tabular-nums select-none"
      >
        {display}
      </Text>
      <IconButton
        size="sm"
        variant="quiet"
        label={`Increase ${label}`}
        disabled={disabled || value >= max}
        onClick={() => stepTo(value + step)}
      >
        <Plus />
      </IconButton>
    </div>
  );
}
