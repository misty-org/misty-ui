import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "../class_names";
import type { ItemTone } from "../icons/item_tones";

const badgeVariants = cva(
  [
    "group/badge inline-flex h-(--ui-tag-size) w-fit shrink-0 items-center justify-center gap-1 overflow-hidden",
    "whitespace-nowrap rounded-sm border border-transparent px-1.5 text-caption font-normal",
    "[&>svg]:pointer-events-none [&>svg]:size-3",
  ],
  {
    variants: {
      variant: {
        default: "bg-charcoal-active text-cream-bright",
        secondary: "bg-charcoal-card text-cream",
        outline: "bg-row-hover text-cream",
        /** A count over an icon or beside a filter: a small round bubble. */
        count: "h-4 min-w-4 rounded-full bg-charcoal-active px-1 text-micro text-cream-bright",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

const badgeToneClass: Record<ItemTone, string> = {
  blue: "border-tone-blue/25 bg-tone-blue/15 text-tone-blue",
  red: "border-tone-red/25 bg-tone-red/15 text-tone-red",
  green: "border-tone-green/25 bg-tone-green/15 text-tone-green",
  orange: "border-tone-orange/25 bg-tone-orange/15 text-tone-orange",
  violet: "border-tone-violet/25 bg-tone-violet/15 text-tone-violet",
  pink: "border-tone-pink/25 bg-tone-pink/15 text-tone-pink",
  amber: "border-tone-amber/25 bg-tone-amber/15 text-tone-amber",
  teal: "border-tone-teal/25 bg-tone-teal/15 text-tone-teal",
  sand: "border-tone-sand/25 bg-tone-sand/15 text-tone-sand",
};

function normalizeHex(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return `#${cleaned}`;
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return `#${cleaned[0]}${cleaned[0]}${cleaned[1]}${cleaned[1]}${cleaned[2]}${cleaned[2]}`;
  }
  return null;
}

type BadgeProps = React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    asChild?: boolean;
    /**
     * A colored mark whose color says what it is, such as a file's kind or a status: the tone's
     * text over a faint fill and subtle border of it, in place of the variant's.
     */
    tone?: ItemTone;
    /**
     * An external `#rrggbb` (or 6-hex) tint, such as a GitHub issue label's color: draws a soft
     * translucent pill with legible tinted text and subtle matching border in both dark and light
     * themes. Takes precedence over `tone` and `variant`.
     */
    color?: string | null;
  };

function Badge({
  className,
  variant = "default",
  asChild = false,
  tone,
  color,
  style,
  ...props
}: BadgeProps) {
  const Comp = asChild ? Slot : "span";
  const hex = normalizeHex(color);
  const customStyle = hex
    ? ({
        ...style,
        "--badge-color": hex,
        backgroundColor: "color-mix(in srgb, var(--badge-color) 16%, transparent)",
        borderColor: "color-mix(in srgb, var(--badge-color) 32%, transparent)",
        color:
          "light-dark(color-mix(in srgb, var(--badge-color) 55%, var(--misty-theme-text-bright)), color-mix(in srgb, var(--badge-color) 70%, var(--misty-theme-text-bright)))",
      } as React.CSSProperties)
    : style;

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      data-tone={hex ? undefined : tone}
      data-color={hex ? "" : undefined}
      className={cn(
        badgeVariants({ variant }),
        !hex && tone && badgeToneClass[tone],
        hex && "bg-transparent text-cream",
        className,
      )}
      style={customStyle}
      {...props}
    />
  );
}

export { Badge };
