import { Slot, Slottable } from "@radix-ui/react-slot";
import * as React from "react";

import { cn } from "../class_names";
import { controlFrame, fieldInset } from "./control_frame";
import { useCompactControls, useFooterControls, useOnRow } from "./RowContext";
import { useTouch } from "../lib/FormFactor";
import { usePressFeedback, usePressRef } from "../touch/press";

/**
 * The four roles. primary is the one filled call to action on a surface (at most one);
 * secondary is the bordered everyday button; quiet is a wash on hover and nothing else, for
 * toolbars and inline actions; danger is only for what deletes.
 *
 * A button never shows loading. While its work runs it is just disabled, and progress shows
 * where the work happens: the row, item or content it changes.
 */
export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";

/** Heights are six steps for row tools, eight by default and nine for large actions. */
export type ButtonSize = "sm" | "md" | "lg";

/**
 * How much room sits inside the button. `"default"` matches desktop toolbars and rows;
 * `"roomy"` gives standalone web and hero buttons fuller padding and height without changing
 * desktop controls.
 */
export type ButtonPadding = "default" | "roomy";

/**
 * `overlay` is the one sanctioned look outside the four roles: a dark translucent disc for
 * controls drawn over images and video, where a role would vanish into the picture.
 * Only media viewers use it, usually through IconButton.
 */
/**
 * Looks past the four roles: `overlay` for controls over images and video; `soft`, a solid square
 * in a soft wash, for a button that stands in another's place in a slot (Stop in Send's place
 * while a reply runs); and the store's own two for getting something (Get, Install, Make agent,
 * Update): `get` on every item of a shelf and `get-filled` as the one action of an item's details,
 * both the filled primary look (white in the dark theme, black in the light one); and `hang-up`, a
 * call's Leave, filled in the window's close red with a white glyph so ending a call reads at a
 * glance, as every call app's does. Only a call's Leave (`CallLeave`) and Decline wear it.
 * `hang-up-quiet` is the same Leave set quiet among other quiet buttons (the sidebar's call
 * dock): the danger tone on a faint wash of it, filling the close red only under the pointer.
 */
export type ButtonLook =
  ButtonVariant | "overlay" | "soft" | "get" | "get-filled" | "hang-up" | "hang-up-quiet";

export type ButtonJustify = "center" | "start" | "end" | "between" | "none";

type IconComponent = React.ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

/** A glyph for `icon` and `iconEnd`: a Lucide icon (or any icon component), or an element. */
export type ButtonIcon = IconComponent | React.ReactNode;

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Defaults to secondary. */
  variant?: ButtonLook | null;
  /** Defaults to md (eight steps). */
  size?: ButtonSize | null;
  /** Defaults to "default" (desktop toolbar/row inset); use "roomy" for fuller standalone buttons. */
  padding?: ButtonPadding | null;
  justify?: ButtonJustify | null;
  /**
   * The leading glyph before the label, for a button that moves around the app or shows something
   * (a toolbar's tool, a status bar's item). Never on a button that submits or commits
   * something (Continue, Save, Send, Sign in, Install, Delete): that one is its words alone.
   */
  icon?: ButtonIcon;
  /** The trailing glyph after the label, such as a chevron. Never on a button that submits. */
  iconEnd?: ButtonIcon;
  /**
   * A short muted second line under the label, for one of a row of choices that says what
   * follows from it (a review grade and when the card comes back). The button stacks the two
   * lines, twelve steps tall and at least twenty-four steps wide; every choice in the row has one.
   */
  caption?: React.ReactNode;
  /**
   * Gives way first when its bar runs short: it narrows below its label, which fades out at the
   * cut (an `OverflowFadeText` label), as a breadcrumb's folder does.
   */
  shrink?: boolean;
  /**
   * Fills what holds it, however wide. Only for a button that stands as a row or a tile: a
   * select's trigger, a row of a list or a popup's menu, a launcher's tile. Every other button
   * stops at `--ui-button-max`, a share of what holds it (styles/desktop.css), or at its own
   * label when that is longer.
   */
  fill?: boolean;
  /**
   * Hugs a picture at its start (a Space's mark, a person's face), as a breadcrumb's place does:
   * the picture sits near the button's edge, so the button's edge lines up with the page's gutter.
   */
  snug?: boolean;
  /**
   * Every label the button shows as its state changes (Invite, then Sent): it keeps the width of
   * the widest, so it never jumps and a column of them stays even. Not with `asChild`.
   */
  widthOf?: readonly string[];
  /** Styles its one child instead, such as a router Link. */
  asChild?: boolean;
  /** Defaults to "button": a form's submit button says `type="submit"`. */
  type?: "button" | "submit" | "reset";
}

const baseClass = cn(
  "group/button inline-flex shrink-0 items-center border border-transparent",
  "min-w-min max-w-(--ui-button-max)",
  "bg-clip-padding text-control font-medium whitespace-nowrap",
  "cursor-pointer transition-none outline-none select-none",
  "disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-not-allowed",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0",
);

const primaryClass = cn(
  "bg-cream-bright bg-clip-border text-charcoal-bg",
  "hover:bg-cream-action-hover focus-visible:bg-cream-action-hover",
  "aria-expanded:bg-cream-action-hover data-[state=open]:bg-cream-action-hover",
);

const variantClass: Record<ButtonLook, string> = {
  primary: primaryClass,
  secondary: cn(
    "bg-control-hover bg-clip-border text-cream-bright",
    "hover:bg-control-active focus-visible:bg-control-active",
    "aria-expanded:bg-control-active aria-pressed:bg-control-active",
    "data-[state=open]:bg-control-active",
  ),
  quiet: cn(
    "bg-clip-border text-cream-muted hover:bg-control-hover hover:text-cream",
    "focus-visible:bg-control-hover focus-visible:text-cream",
    "aria-pressed:bg-control-active aria-pressed:text-cream",
    "aria-expanded:bg-control-active aria-expanded:text-cream",
    "data-[state=open]:bg-control-active data-[state=open]:text-cream",
    "data-[active=true]:bg-control-active data-[active=true]:text-cream",
  ),
  danger: cn(
    "bg-danger-wash bg-clip-border text-danger",
    "hover:bg-danger/22 focus-visible:bg-danger/22",
    "aria-expanded:bg-danger/22 data-[state=open]:bg-danger/22",
  ),
  soft: cn(
    "bg-control-hover bg-clip-border text-cream hover:bg-control-active hover:text-cream-bright",
    "focus-visible:bg-control-active aria-pressed:text-cream-bright",
  ),
  get: primaryClass,
  "get-filled": primaryClass,
  "hang-up": cn(
    "bg-window-close bg-clip-border text-white",
    "hover:bg-window-close/85 focus-visible:bg-window-close/85",
  ),
  "hang-up-quiet": cn(
    "bg-danger-wash bg-clip-border text-danger",
    "hover:bg-window-close hover:text-white focus-visible:bg-window-close focus-visible:text-white",
  ),
  overlay: cn(
    "border-cream/10 bg-charcoal-bg/75 text-cream backdrop-blur-sm",
    "hover:bg-charcoal-bg/90 hover:text-cream-bright",
    "focus-visible:bg-charcoal-bg/90 focus-visible:text-cream-bright",
  ),
};

const sizeClass: Record<ButtonSize, string> = {
  sm: cn(
    controlFrame.sm,
    fieldInset.sm,
    "gap-1 [&>svg.lucide:not([class*='size-'])]:size-(--ui-icon-compact)",
    "has-data-[icon=inline-start]:pl-1.5 has-data-[icon=inline-end]:pr-1.5",
  ),
  md: cn(
    controlFrame.md,
    fieldInset.md,
    "gap-(--ui-control-gap)",
    "has-data-[icon=inline-start]:pl-(--ui-icon-inset) has-data-[icon=inline-end]:pr-(--ui-icon-inset)",
  ),
  lg: cn(
    controlFrame.lg,
    "gap-(--ui-control-gap) px-[calc(var(--ui-control-inset)+var(--spacing))]",
    "has-data-[icon=inline-start]:pl-(--ui-control-inset) has-data-[icon=inline-end]:pr-(--ui-control-inset)",
  ),
};

const roomyClass: Record<ButtonSize, string> = {
  sm: "h-7 gap-1.5 px-3 has-data-[icon=inline-start]:pl-2.5 has-data-[icon=inline-end]:pr-2.5",
  md: "gap-2 px-4 has-data-[icon=inline-start]:pl-3.5 has-data-[icon=inline-end]:pr-3.5",
  lg: "h-10 gap-2.5 px-5 text-body has-data-[icon=inline-start]:pl-4 has-data-[icon=inline-end]:pr-4",
};

const snugClass: Record<ButtonSize, string> = {
  sm: "pr-1.5 has-data-[icon=inline-start]:pl-0.5",
  md: "pr-2 has-data-[icon=inline-start]:pl-1",
  lg: "pr-3 has-data-[icon=inline-start]:pl-1.5",
};

const justifyClass: Record<ButtonJustify, string> = {
  center: "justify-center",
  start: "justify-start",
  end: "justify-end",
  between: "justify-between",
  none: "",
};

function buttonClassName(
  variant: ButtonLook,
  size: ButtonSize,
  justify: ButtonJustify,
  className?: string,
) {
  return cn(
    baseClass,
    variantClass[variant],
    sizeClass[size],
    justifyClass[justify],
    className,
  );
}

function isIconComponent(icon: ButtonIcon): icon is IconComponent {
  if (typeof icon === "function") return true;
  return (
    typeof icon === "object" &&
    icon !== null &&
    !React.isValidElement(icon) &&
    "$$typeof" in icon
  );
}

function renderIcon(icon: ButtonIcon, side: "inline-start" | "inline-end") {
  if (icon === null || icon === undefined || typeof icon === "boolean")
    return null;
  if (isIconComponent(icon)) {
    const Icon = icon;
    return <Icon data-icon={side} aria-hidden="true" />;
  }
  if (React.isValidElement(icon))
    return React.cloneElement(
      icon as React.ReactElement<Record<string, unknown>>,
      {
        "data-icon": side,
      },
    );
  return icon;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      padding,
      justify,
      icon,
      iconEnd,
      caption,
      shrink = false,
      fill = false,
      snug = false,
      widthOf,
      asChild = false,
      children,
      type,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    const label =
      widthOf?.length && !asChild ? (
        <span className="grid justify-items-center">
          {widthOf.map((each) => (
            <span key={each} aria-hidden="true" className="invisible col-start-1 row-start-1">
              {each}
            </span>
          ))}
          <span className="col-start-1 row-start-1">{children}</span>
        </span>
      ) : (
        children
      );
    const onRow = useOnRow();
    const compact = useCompactControls();
    const inFooter = useFooterControls();
    const touch = useTouch();
    // A footer's buttons read as one set: one height, one padding, each as wide as its own label and
    // never narrower. An IconButton there keeps its square.
    const footerSide = !touch && !fill && !("data-icon-button" in props) && inFooter;
    const resolvedVariant =
      footerSide === "end" && variant === "quiet" ? "secondary" : (variant ?? "secondary");
    const resolvedSize = compact ? "sm" : inFooter ? (touch ? "lg" : "md") : (size ?? "md");
    const resolvedPadding = padding ?? "default";
    const resolvedJustify = justify ?? "center";
    const press = usePressRef(ref);
    usePressFeedback(press.own, { kind: "control" });
    return (
      <Comp
        data-slot="button"
        data-row-control={onRow ? "" : undefined}
        data-touch-hit={touch ? "" : undefined}
        data-variant={resolvedVariant}
        data-size={resolvedSize}
        data-padding={resolvedPadding !== "default" ? resolvedPadding : undefined}
        data-justify={resolvedJustify}
        className={buttonClassName(
          resolvedVariant,
          resolvedSize,
          resolvedJustify,
          cn(
            resolvedPadding === "roomy" && roomyClass[resolvedSize],
            caption != null && "h-12 min-w-24 flex-col gap-0",
            fill && "min-w-0 max-w-none",
            shrink && "min-w-0 shrink",
            // Content too wide for it is cut at its end, never at both sides.
            shrink && resolvedJustify === "center" && "justify-center-safe",
            snug && snugClass[resolvedSize],
            footerSide && "[--ui-control-inset:0.625rem]",
            footerSide && "max-w-full",
            footerSide === "end" && "min-w-14",
            // Its bare label, not its unseen edge, lines up with the dialog's content.
            footerSide === "start" && resolvedVariant === "quiet" && "first:-ml-2.5",
            className,
          ),
        )}
        ref={press.ref}
        type={type ?? (asChild ? undefined : "button")}
        {...props}
      >
        {renderIcon(icon, "inline-start")}
        <Slottable>{label}</Slottable>
        {caption != null ? (
          <span className="text-caption text-cream-muted">{caption}</span>
        ) : null}
        {renderIcon(iconEnd, "inline-end")}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { Button };
