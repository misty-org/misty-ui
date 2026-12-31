import { cn } from "../classNames";
import type { ItemTone } from "@misty-ui/shared/icons/itemTones";
import { Tooltip } from "../overlays/Tooltip";
import { tagToneName } from "@misty-ui/shared/display/tagTones";

export { tagToneName };

/** Finder's tag colors by its numbers, 1 to 7; 0 is a tag with no color. */
const tagTones: ReadonlyArray<{ dot: string; edge: string; tone?: ItemTone }> = [
  { dot: "bg-tag-gray", edge: "border-tag-gray" },
  { dot: "bg-tag-green", edge: "border-tag-green", tone: "green" },
  { dot: "bg-tag-purple", edge: "border-tag-purple", tone: "violet" },
  { dot: "bg-tag-blue", edge: "border-tag-blue", tone: "blue" },
  { dot: "bg-tag-yellow", edge: "border-tag-yellow", tone: "amber" },
  { dot: "bg-tag-red", edge: "border-tag-red", tone: "red" },
  { dot: "bg-tag-orange", edge: "border-tag-orange", tone: "orange" },
];

function tagTone(color: number) {
  return Number.isInteger(color) && color >= 1 && color <= 7
    ? tagTones[color - 1]
    : null;
}

/**
 * The matching `ItemTone` for a Finder tag number (2 Green → `"green"`, 3 Purple → `"violet"`,
 * etc.), or `undefined` for Gray / No color, so a label can also render as a tinted `Badge`.
 */
export function tagToneItem(color: number): ItemTone | undefined {
  return tagTone(color)?.tone;
}

/** A Finder tag: its name and its color, by Finder's number (0 for none). */
export type FinderTagMark = { name: string; color: number };

const dotClass = "inline-block size-2.5 shrink-0 rounded-full";

function Dot({ color, className }: { color: number; className?: string }) {
  const tone = tagTone(color);
  return (
    <span
      aria-hidden="true"
      data-slot="tag-dot"
      className={cn(
        dotClass,
        tone ? tone.dot : "border border-cream-muted",
        className,
      )}
    />
  );
}

/**
 * One Finder tag's color as a small round mark, like `RoleDot`: before a tag's name in a menu or
 * the sidebar, or alone where it names itself. `color` is Finder's number, 1 to 7 (0 or any other
 * number draws a hollow ring, a tag with no color). `label` is its accessible name, usually the
 * tag's name. Several tags on one item are `TagDots`, never a row of these.
 */
export function TagDot({
  color,
  label,
  shape = "dot",
  hollow = false,
  className,
}: {
  color: number;
  label: string;
  /** `square` is a calendar's color, as large as a row's icon, beside the calendar's name. */
  shape?: "dot" | "square";
  /** Only the edge in its color, for a calendar that is turned off. */
  hollow?: boolean;
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label={label}
      className={cn("inline-flex shrink-0", className)}
    >
      <Dot
        color={color}
        className={cn(
          shape === "square" && "size-3.5 rounded-sm",
          hollow && "bg-transparent border-2 opacity-70",
          hollow && tagTone(color)?.edge,
        )}
      />
    </span>
  );
}

/** How many dots show before the rest are only named. */
const mostDots = 3;

/** "Work", "Work and Home", "Work, Home and Later". */
function tagList(tags: ReadonlyArray<FinderTagMark>) {
  const names = tags.map((tag) => tag.name);
  return names.length < 2
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/**
 * An item's Finder tags after its name, as Finder draws them: up to three dots overlapping, each
 * cut out of the one under it by a ring of the page's color, and every tag named in Misty's
 * tooltip ("Work, Home and Later"). Show nothing for an item with no tags. Only the colored tags
 * draw a dot, unless none has a color. For a single tag's color in a menu use `TagDot`. The ring
 * is the page's color, or the card's (`ring="card"`) where the dots sit on a card.
 */
export function TagDots({
  tags,
  ring = "page",
  className,
}: {
  tags: ReadonlyArray<FinderTagMark>;
  ring?: "page" | "card";
  className?: string;
}) {
  if (tags.length === 0) return null;
  const colored = tags.filter((tag) => tagTone(tag.color));
  const shown = (colored.length ? colored : tags).slice(0, mostDots);
  const label = tagList(tags);
  return (
    <Tooltip content={label}>
      <span
        role="img"
        aria-label={`Tags: ${label}`}
        data-slot="tag-dots"
        className={cn("flex h-4 shrink-0 items-center -space-x-1", className)}
      >
        {shown.map((tag, index) => (
          <Dot
            key={`${tag.name}-${index}`}
            color={tag.color}
            className={
              shown.length > 1
                ? cn(
                    "ring-2",
                    ring === "card" ? "ring-charcoal-card" : "ring-charcoal-bg",
                  )
                : undefined
            }
          />
        ))}
      </span>
    </Tooltip>
  );
}
