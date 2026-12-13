import { Check } from "lucide-react";
import * as React from "react";

import { cn } from "../class_names";

const tileSize = {
  sm: "size-6 [&>*]:max-h-4.5 [&>*]:max-w-4.5",
  md: "size-8 [&>*]:max-h-6 [&>*]:max-w-6",
  /** A shelf's 72px slot (`ShelfItem`): a mark sits inset, a picture fills it with the tile's corners. */
  tile: "size-16 [&>*]:max-h-10 [&>*]:max-w-10",
  /** A larger 126px slot: the same, twice as large. */
  hero: "size-28 [&>*]:max-h-20 [&>*]:max-w-20",
} as const;

/**
 * The box a catalog logo stands in. A logo stands bare, with no fill or edge behind it, in its own
 * colors; only a picture (a maker's GitHub avatar) takes a shape, as an avatar does.
 */
export function LogoTile({
  size = "md",
  cover = false,
  children,
}: {
  size?: keyof typeof tileSize;
  /** The logo is a picture that fills the box (an avatar), rather than a mark set inside it. */
  cover?: boolean;
  children: React.ReactNode;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        tileSize[size],
        cover &&
          "overflow-hidden [&>*]:size-full [&>*]:max-h-none [&>*]:max-w-none [&>img]:object-cover",
        cover &&
          (size === "hero"
            ? "rounded-[calc(var(--spacing)*6.5)]"
            : size === "tile"
              ? "rounded-[calc(var(--spacing)*3.75)]"
              : "rounded-md"),
      )}
    >
      {children}
    </span>
  );
}

/** "Installed", in the text color with a plain check: done, without a status color. */
export function CatalogDone({ label = "Installed" }: { label?: string }) {
  return (
    <span className="inline-flex h-8 items-center gap-1.5 px-1 text-control text-cream">
      <Check aria-hidden="true" className="size-4" />
      {label}
    </span>
  );
}
