import * as React from "react";
import { Button, type ButtonIcon, type ButtonProps } from "../controls/Button";
import { IconButton, type IconButtonProps } from "../controls/IconButton";
import { controlFrame, fieldInset } from "../controls/control_frame";
import { Pressable } from "../controls/Pressable";
import { cn } from "../class_names";
import { Text } from "../display/Text";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { MenuChevron } from "./MenuChevron";
import { MenuIconSlot } from "./MenuItem";
import { DropdownMenuTrigger } from "./DropdownMenu";
import { PopoverTrigger } from "./Popover";

type MenuTriggerProps = Omit<
  ButtonProps,
  | "asChild"
  | "size"
  | "children"
  | "value"
  | "variant"
  | "icon"
  | "iconEnd"
  | "title"
> & {
  /** Accessible name and tooltip; also the visible text unless `value` is given. */
  label: string;
  /** A leading glyph, a Lucide icon (`icon={Settings}`) or an element. */
  icon?: ButtonIcon;
  /** Current selection shown in place of the label, e.g. a picked model. It fades when long. */
  value?: React.ReactNode;
  /** Just the icon, as a toolbar button; `label` becomes its tooltip. */
  iconOnly?: boolean;
  /**
   * The chevron that turns over while open. On by default for labeled triggers; icon-only ones
   * turn it on where the menu holds a choice rather than actions.
   */
  chevron?: boolean;
  /** The command's shortcut, shown in the tooltip while shortcut hints are on (icon-only). */
  shortcut?: string;
  /** Opens a DropdownMenu by default; "popover" for a Popover with rich content. */
  kind?: "menu" | "popover";
  /** Defaults to quiet. A page's New is `primary`. */
  variant?: IconButtonProps["variant"];
  /** sm 27 or md 36 (the default), so a trigger matches the row it sits in. */
  size?: IconButtonProps["size"];
  /**
   * Quiet text instead of a button, for a value at the end of a row that opens its menu (the
   * session card's folder): caption size and muted, with no box and no fill, brightening under
   * the pointer and while open. Takes no icon or chevron.
   */
  plain?: boolean;
  /**
   * Shows the whole value, never fading it, for a title whose length is capped where it is typed
   * (a Space's name). Its neighbours give way instead.
   */
  fit?: boolean;
  /**
   * The name of a place that opens its menu, set as a name rather than a control: a sidebar's
   * Space, a docs site's section, a channel column's place. Semibold and bright, the chevron right
   * after it, as one compact button only as wide as what it holds. The name is shown whole, never
   * faded: a long one wraps onto a second line. Its row holds no other control of the place's
   * (only the window sidebar's Hide sidebar, at the end); the place's actions (Invite people) live
   * in its menu. Use `heading="page"` in a page bar to line up with a plain page title.
   */
  heading?: boolean | "page";
  /**
   * With `heading`: the place's own picture, such as the Space's avatar, inside the button before
   * the name, as a NavRow holds its mark: a 40.5px button with one wash over the picture, the
   * name and the chevron, the picture drawn 31.5px, an agent row's face size (it fills that box), set 4.5px inside the wash on
   * every side. The button starts where the NavRows under it start, so its wash lines up with
   * theirs. A picture the person may change is
   * edited in the menu's own header (`ProfileCardHeader`'s `onFaceEdit`), never on this mark.
   */
  mark?: React.ReactNode;
};

/**
 * The one button that opens a DropdownMenu, or a Popover with kind="popover": a labeled button,
 * an icon (`iconOnly`), quiet text at a row's end (`plain`) or a place's name (`heading`, the
 * sidebar's Space). Labeled triggers end in the MenuChevron unless `chevron={false}`. Features
 * never draw their own; a field that picks a value is Select instead.
 *
 * ```tsx
 * <DropdownMenu>
 *   <MenuTrigger label="Model" value={model.name} icon={Cpu} />
 *   <DropdownMenuContent>…</DropdownMenuContent>
 * </DropdownMenu>
 * ```
 */
const MenuTrigger = React.forwardRef<HTMLButtonElement, MenuTriggerProps>(
  (
    {
      label,
      icon,
      value,
      iconOnly = false,
      chevron,
      shortcut,
      variant,
      className,
      kind = "menu",
      size,
      plain = false,
      fit = false,
      heading = false,
      mark,
      ...props
    },
    ref,
  ) => {
    const Trigger = kind === "popover" ? PopoverTrigger : DropdownMenuTrigger;
    if (plain) {
      const { justify: _justify, ...rest } = props;
      return (
        <Trigger asChild>
          <Pressable
            ref={ref}
            wash="text"
            aria-label={value === undefined ? undefined : label}
            className={cn(
              "inline-flex min-w-0 max-w-full items-center rounded-md px-0.5",
              "text-meta font-normal whitespace-nowrap text-cream",
              "data-[state=open]:text-cream-bright",
              className,
            )}
            {...rest}
          >
            <OverflowFadeText full>{value ?? label}</OverflowFadeText>
          </Pressable>
        </Trigger>
      );
    }
    if (heading) {
      const { justify: _justify, ...rest } = props;
      const frameSize = size ?? "md";
      const trigger = (
        <Trigger asChild>
          <Pressable
            ref={ref}
            type="button"
            wash="control"
            data-slot="menu-trigger-heading"
            aria-label={value === undefined ? undefined : label}
            className={cn(
              "inline-flex w-fit max-w-full min-w-0 flex-none items-center text-left",
              "data-[state=open]:bg-control-active",
              mark
                ? "h-9 gap-(--ui-row-gap) rounded-md pr-(--ui-icon-inset) pl-1"
                : cn(controlFrame[frameSize], fieldInset[frameSize]),
              // Let the wash extend into the bar inset without taking width from the title.
              heading === "page" && "-mx-(--ui-control-inset) max-w-[calc(100%+var(--ui-control-inset)*2)]",
              className,
            )}
            {...rest}
          >
            {mark ? (
              <span className="grid size-9 flex-none place-items-center">
                {mark}
              </span>
            ) : null}
            <span
              className={cn(
                "flex min-w-0 items-center",
                frameSize === "sm" ? "gap-1" : "gap-(--ui-control-gap)",
              )}
            >
              <Text
                tone={heading === "page" ? undefined : "bright"}
                size={heading === "page" ? "page" : "control"}
                weight="semibold"
                full
              >
                {value ?? label}
              </Text>
              <MenuChevron />
            </span>
          </Pressable>
        </Trigger>
      );
      return trigger;
    }
    if (iconOnly) {
      const withChevron = chevron ?? false;
      return (
        <Trigger asChild>
          <IconButton
            ref={ref}
            label={label}
            shortcut={shortcut}
            size={size ?? "md"}
            variant={variant ?? "quiet"}
            className={cn(
              withChevron && "w-auto min-w-fit gap-0.5 px-1",
              className,
            )}
            {...props}
          >
            <MenuIconSlot icon={icon} inButton />
            {withChevron && <MenuChevron />}
          </IconButton>
        </Trigger>
      );
    }
    const withChevron = chevron ?? true;
    return (
      <Trigger asChild>
        <Button
          ref={ref}
          type="button"
          variant={(variant === "overlay" ? "quiet" : variant) ?? "quiet"}
          size={size ?? "md"}
          icon={icon}
          fill
          aria-label={value === undefined ? undefined : label}
          className={cn(
            fit ? "shrink-0" : "min-w-0",
            className,
          )}
          {...props}
        >
          {fit ? (
            <span className="whitespace-nowrap">{value ?? label}</span>
          ) : (
            <OverflowFadeText full>{value ?? label}</OverflowFadeText>
          )}
          {withChevron && (
            <MenuChevron className={variant === "primary" ? "text-current" : undefined} />
          )}
        </Button>
      </Trigger>
    );
  },
);
MenuTrigger.displayName = "MenuTrigger";

export { MenuTrigger };
export type { MenuTriggerProps };
