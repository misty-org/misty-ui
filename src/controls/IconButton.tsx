import * as React from "react";
import { useCompactControls, useOnRow } from "./RowContext";

import { cn } from "../class_names";
import { Badge } from "../display/Badge";
import { IndicatorDot } from "../display/IndicatorDot";
import {
  Tooltip,
  type TooltipProps,
  type TooltipSide,
} from "../overlays/Tooltip";
import { Button, type ButtonLook, type ButtonProps } from "./Button";

/** RowTools and inline closers use sm. Toolbars use the default md. */
export type IconButtonSize = "sm" | "md";

/** Button's roles, plus `overlay` for controls drawn over images and video only. */
export type IconButtonVariant = ButtonLook;

const sizeClass: Record<IconButtonSize, string> = {
  sm: "h-6 w-6",
  md: "h-8 w-8",
};

/**
 * The one icon-only button. Its label is its accessible name and its Tooltip, with the shortcut
 * after it while shortcut hints are on; it never uses the system title. The icon is its child and
 * keeps the same glyph size everywhere. A button inside another control keeps that glyph with half
 * the inset.
 * With `asChild` it styles its child, such as a router Link.
 */
const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      "aria-label": ariaLabel,
      children,
      className,
      label,
      hint,
      shortcut,
      tooltipSide,
      tooltipControl,
      size,
      type = "button",
      variant,
      count,
      state,
      ...props
    },
    ref,
  ) => {
    const shownCount =
      count && count > 0 ? (count > 99 ? "99+" : String(count)) : null;
    const onRow = useOnRow();
    const compact = useCompactControls();
    const resolvedSize = onRow || compact ? "sm" : (size ?? "md");
    const popup = props["aria-haspopup"];
    const opensMenu =
      popup !== undefined && popup !== false && popup !== "false";
    return (
      <Tooltip
        content={hint || label}
        shortcut={shortcut}
        side={tooltipSide}
        control={tooltipControl}
        longPress={!opensMenu && !props.disabled}
      >
        <Button
          ref={ref}
          type={type}
          data-icon-button=""
          variant={variant ?? "quiet"}
          size={resolvedSize}
          aria-label={
            ariaLabel ?? (shownCount ? `${label} (${shownCount})` : label)
          }
          className={cn(
            "shrink-0 justify-center gap-0 p-0 shadow-none",
            (shownCount || state) && "relative",
            sizeClass[resolvedSize],
            className,
          )}
          {...props}
        >
          {shownCount ? (
            <>
              {children}
              <Badge
                variant="count"
                aria-hidden="true"
                className="pointer-events-none absolute -right-1.5 -bottom-1"
              >
                {shownCount}
              </Badge>
            </>
          ) : state ? (
            <>
              {children}
              <IndicatorDot state={state} className="top-1.5 right-1.5" />
            </>
          ) : (
            children
          )}
        </Button>
      </Tooltip>
    );
  },
);
IconButton.displayName = "IconButton";
export { IconButton };

export type IconButtonProps = Omit<
  ButtonProps,
  "size" | "variant" | "icon" | "iconEnd" | "title"
> & {
  /** The icon inherits the size of its control. */
  children: React.ReactNode;
  /** What it does, in sentence case: its accessible name and its tooltip. */
  label: string;
  /**
   * The tooltip's text when it says more than the label: what a check does, or why a toggle
   * can't change here. The label stays the accessible name.
   */
  hint?: string;
  /** The command's shortcut as it reads, such as "⌘N", shown after the label while hints are on. */
  shortcut?: string;
  /** Which side of the button the tooltip opens on. Defaults to top, flipping when there's no room. */
  tooltipSide?: TooltipSide;
  /** For menus that return keyboard focus without a fresh hover or Tab. */
  tooltipControl?: TooltipProps["control"];
  /** Defaults to quiet. */
  variant?: IconButtonVariant | null;
  /** Defaults to md (eight steps). */
  size?: IconButtonSize | null;
  /** A count over the icon's corner, such as a view's changed files; nothing at zero. */
  count?: number;
  /**
   * A state dot on the icon's corner, as `IndicatorDot` draws it on a picture: something waits
   * where the button leads (`results`).
   * Never with `count`; the label says what the dot means.
   */
  state?: "waiting" | "working" | "results" | "failed";
};
