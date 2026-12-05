import { Palette } from "lucide-react";
import * as React from "react";
import { cn } from "../class_names";

type SwatchShape = "circle" | "square";

const swatchClass = (shape: SwatchShape) =>
  cn(
    "size-5 shrink-0 cursor-pointer border border-charcoal-border outline-none transition-[box-shadow,border-color]",
    "hover:border-cream-muted focus-visible:border-cream",
    "aria-pressed:shadow-[0_0_0_1px_var(--color-charcoal-card),0_0_0_0.1875rem_var(--color-cream)]",
    "aria-checked:shadow-[0_0_0_1px_var(--color-charcoal-card),0_0_0_0.1875rem_var(--color-cream)]",
    shape === "circle" ? "rounded-full" : "rounded-md",
  );

type ColorSwatchProps = Omit<React.ComponentPropsWithoutRef<"button">, "color" | "children"> & {
  /** Any CSS color; swatches show user or document colors, not theme tokens. */
  color: string;
  label: string;
  selected?: boolean;
  shape?: SwatchShape;
  /**
   * A radio in a `radiogroup` instead of a toggle: the picked swatch is `aria-checked` rather
   * than `aria-pressed`, with the same mark.
   */
  radio?: boolean;
};

/** One pickable color. Pens, highlighters, and backgrounds all use these. */
const ColorSwatch = React.forwardRef<HTMLButtonElement, ColorSwatchProps>(
  (
    { color, label, selected = false, shape = "circle", radio = false, className, style, ...props },
    ref,
  ) => (
    <button
      ref={ref}
      type="button"
      data-slot="color-swatch"
      role={radio ? "radio" : undefined}
      aria-label={label}
      aria-pressed={radio ? undefined : selected}
      aria-checked={radio ? selected : undefined}
      className={cn(swatchClass(shape), className)}
      style={{ ...style, backgroundColor: color }}
      {...props}
    />
  ),
);
ColorSwatch.displayName = "ColorSwatch";

type CustomColorSwatchProps = {
  value: string;
  label: string;
  onChange: (color: string) => void;
  /** The color picked here is the one in use: the swatch wears it and the picked ring. */
  selected?: boolean;
  shape?: SwatchShape;
};

/**
 * Opens the system color picker, as the last swatch of a row of ColorSwatches: the same size,
 * shape and edge as they have, holding the palette glyph, or, once a color picked here is the one
 * in use (`selected`), wearing that color and the picked ring as any swatch would.
 */
function CustomColorSwatch({
  value,
  label,
  onChange,
  selected = false,
  shape = "circle",
}: CustomColorSwatchProps) {
  return (
    <label
      data-slot="custom-color-swatch"
      aria-checked={selected}
      className={cn(
        swatchClass(shape),
        "relative grid place-items-center text-cream-muted hover:text-cream focus-within:border-cream",
      )}
      style={selected ? { backgroundColor: value } : undefined}
    >
      {selected ? null : <Palette className="pointer-events-none" />}
      <input
        type="color"
        className="absolute inset-0 size-full cursor-pointer opacity-0"
        value={value}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

/**
 * A color shown, not picked: a small square of it beside a value such as `rgb(…)`, so the value
 * reads as the color it is. A faint inner edge keeps it visible on a fill of the same color.
 */
function ColorChip({ color, className }: { color: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-slot="color-chip"
      className={cn(
        "size-2.5 shrink-0 rounded-sm",
        "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--misty-theme-text)_25%,transparent)]",
        className,
      )}
      style={{ background: color }}
    />
  );
}

export { ColorChip, ColorSwatch, CustomColorSwatch };
