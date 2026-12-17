import type { ReactNode } from "react";

import { cn } from "../class_names";
import { glyphSize } from "../icons/glyph_size";
import { Mark } from "../icons/Mark";
import { Avatar, type AvatarSize, type AvatarTone } from "./Avatar";

const glyphSteps: Record<Exclude<AvatarSize, "glyph">, number> = {
  xs: 3,
  sm: 4,
  default: 5,
  lg: 5.5,
  xl: 10,
};

// Resolve dimensions in the surrounding grid. Percentages on a plated mark
// can otherwise be relative to an intrinsically sized contrast plate.
const markSteps: Record<Exclude<AvatarSize, "glyph">, number> = {
  xs: 5,
  sm: 7,
  default: 9,
  lg: 10,
  xl: 18,
};

const glyphClass: Record<AvatarSize, string> = {
  glyph: "[&_svg]:size-(--ui-icon-detail) text-micro",
  xs: "[&_svg]:size-3 text-caption",
  sm: "[&_svg]:size-(--ui-icon) text-control",
  default: "[&_svg]:size-5 text-title",
  lg: "[&_svg]:size-5.5 text-title",
  xl: "[&_svg]:size-10 text-display",
};

/**
 * An agent's face, round and at an Avatar's size, so an agent sits in a chat or a list
 * exactly where a person's face would. It wears one thing: its engine's `mark` (an id from the
 * marks registry), or as
 * children an emoji, or with `picture` an image that fills it. The mark or glyph is drawn at the
 * face's own size; a feature never sizes it. An engine's mark, an emoji or an initial sits on the
 * agent's own pastel (`tone`, as a person's face takes theirs), so it reads as a face of a person's
 * size; a bare engine mark (no `tone`) fills the face's whole box, so it is as big as the person's face beside it; a one-color mark and an initial take the dark ink people's initials wear there, while a
 * colored mark keeps its own colors. Without a `tone` they stand bare in the face's box. A person's face is an `Avatar`; an app's logo is
 * `AppLogoImage`.
 *
 * ```tsx
 * <AgentFace size="lg" mark="engine:claude" />
 * ```
 */
export function AgentFace({
  size = "default",
  mark,
  tone,
  picture = false,
  className,
  children,
}: {
  size?: AvatarSize;
  /** The engine's mark, as `Mark`'s `of`. */
  mark?: string;
  /**
   * The agent's own pastel behind its mark, emoji or initial, picked per agent as a person's is.
   * Not with `picture`, which fills the face itself.
   */
  tone?: AvatarTone;
  /** The children are a picture that fills the whole face. */
  picture?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const toned = Boolean(tone) && !picture;
  const markSize = size === "glyph"
    ? toned ? glyphSize.detail : glyphSize.standard
    : toned
      ? `calc(var(--spacing) * ${glyphSteps[size]})`
      : `var(--ui-agent-face-size, calc(var(--spacing) * ${markSteps[size]}))`;
  return (
    <Avatar
      size={size}
      aria-hidden="true"
      tone={toned ? tone : undefined}
      className={cn(
        !picture && !toned && "overflow-visible rounded-none border-0 bg-transparent",
        className,
      )}
    >
      <span
        className={cn(
          "grid size-full place-items-center leading-none",
          toned
            ? "text-ink-on-color [&_span[data-mark]]:bg-ink-on-color!"
            : "text-cream-bright",
          picture ? "[&>*]:size-full" : glyphClass[size],
        )}
      >
        {mark ? (
          <Mark of={mark} size={markSize} />
        ) : children}
      </span>
    </Avatar>
  );
}
