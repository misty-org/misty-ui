import type { CSSProperties, ReactNode } from "react";

import { cn } from "../classNames";
import { Pressable } from "../controls/Pressable";
import { isRoleColor } from "@misty-ui/shared/display/roleColors";

export { isRoleColor, roleColorPresets } from "@misty-ui/shared/display/roleColors";

/**
 * The style that carries a role's color to the parts below. Any color a Space picks is mixed a
 * little toward the theme's text, the way the item tones are, so a dark red stays readable on
 * the dark theme and a pale yellow on the light one.
 */
export function roleColorStyle(
  color: string | undefined,
): CSSProperties | undefined {
  return color && isRoleColor(color)
    ? ({ "--role-color": color } as CSSProperties)
    : undefined;
}

const coloredText =
  "text-[color-mix(in_srgb,var(--role-color)_78%,var(--misty-theme-text))]";

/**
 * A person's name in their highest colored role's color, as in a message's header, a reply's
 * preview or the member list. With no color it is the default text.
 */
export function RoleName(props: {
  color?: string;
  children: ReactNode;
  /** `semibold` in a message's header, `medium` in lists. */
  weight?: "medium" | "semibold";
  className?: string;
}) {
  const style = roleColorStyle(props.color);
  return (
    <span
      style={style}
      className={cn(
        props.weight === "semibold" ? "font-semibold" : "font-medium",
        style ? coloredText : "text-cream-bright",
        props.className,
      )}
    >
      {props.children}
    </span>
  );
}

/** A role's color as a small round mark, before its name in a list or a picker. */
export function RoleDot(props: { color?: string }) {
  const style = roleColorStyle(props.color);
  return (
    <span
      aria-hidden="true"
      style={style}
      className={cn(
        "inline-block size-3 shrink-0 rounded-full",
        style ? "bg-[var(--role-color)]" : "bg-cream-muted",
      )}
    />
  );
}

/**
 * A role or person mentioned in a message: "@Moderator" in the role's color over a
 * faint wash of it. Pass `onClick` to open the person's profile or the role's member list.
 */
export function RoleMention(props: {
  color?: string;
  label: string;
  onClick?: () => void;
}) {
  const style = roleColorStyle(props.color);
  const cls = cn(
    "inline-flex items-center rounded-sm px-1 py-0.5 font-medium",
    style
      ? cn(
          coloredText,
          "bg-[color-mix(in_srgb,var(--role-color)_16%,transparent)]",
        )
      : "bg-mention-bg/35 text-cream-bright",
    props.onClick && "cursor-pointer hover:brightness-110",
  );
  if (props.onClick) {
    return (
      <Pressable type="button" style={style} className={cls} onClick={props.onClick}>
        {`@${props.label}`}
      </Pressable>
    );
  }
  return (
    <span style={style} className={cls}>
      {`@${props.label}`}
    </span>
  );
}
