import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "../class_names";
import { RowItem } from "../display/RowItem";
import type { SectionHeadingAction } from "../layout/SectionHeading";
import { RowGroupSection } from "../layout/RowGroup";
import { RowActions } from "../overlays/RowActions";

/**
 * A section of a settings page: its label over one RowGroup of SettingsRows, as the profile card
 * groups its rows. No card edge and no line between rows; sections sit 22.5px apart in a
 * RowGroupStack. Leave `title` off where the page's own title already names the only section.
 * A section whose rows all render nothing (a setting this computer doesn't have) hides,
 * heading and all, so a page never shows an empty fill under a label. Other attributes pass
 * on to the section, so a settings page can mark it for its navigation.
 *
 * ```tsx
 * <SettingsSection title="Startup">
 *   <SettingsRow label="Launch on login"><Switch … /></SettingsRow>
 * </SettingsSection>
 * ```
 */
export function SettingsSection({
  title,
  description,
  action,
  children,
  className,
  ...props
}: Omit<HTMLAttributes<HTMLElement>, "title" | "children"> & {
  title?: string;
  /** A muted line about the whole section, only where it explains something its rows don't. */
  description?: ReactNode;
  action?: SectionHeadingAction;
  children: ReactNode;
  /** Layout only. */
  className?: string;
}) {
  return (
    <RowGroupSection
      {...props}
      title={title}
      description={description}
      action={action}
      className={cn("@container/settings has-[>[data-slot=row-group]:empty]:hidden", className)}
    >
      {children}
    </RowGroupSection>
  );
}

export interface SettingsRowProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  label: string;
  /**
   * A muted line under the label, only where it explains something the label doesn't ("Agents
   * keep working while Misty is in the menu bar"). Most rows have none.
   */
  description?: ReactNode;
  /** The row's control (a Switch, an OptionSelect, a field, a value), at its end. */
  children?: ReactNode;
  /** A row that only applies under the one above it, set in a step. */
  sub?: boolean;
  /** Doesn't apply right now (its parent setting is off): dimmed, with its control kept in place. */
  disabled?: boolean;
  /** The control under the label instead of beside it, for a wide control (a list, a textarea). */
  stacked?: boolean;
  /** Stay horizontal even in narrow popovers, at a tighter row height. */
  compact?: boolean;
  /** A picture before the label, such as an engine's mark. */
  leading?: ReactNode;
  /**
   * What can be done to the thing the row stands for (Sign out of a session), as MenuItems: a ⋯ at
   * the row's end, shown while the row is hovered or holds focus, and the same menu on a
   * right-click. It comes after the row's control, so a value at the end (a time) stays put.
   */
  menu?: ReactNode;
  /** The ⋯ button's name and tooltip; "`label` actions" by default. */
  menuLabel?: string;
}

/**
 * One setting in a SettingsSection: 45px, its label in the control role at the default tone, an
 * optional muted description under it, and its control at the end. On a narrow pane the control
 * drops under the label. `sub` sets a dependent row in a step; `disabled` dims it while it
 * doesn't apply. With `menu` the row gets a ⋯ at its end, shown on hover, for a row that stands
 * for a thing (a session) rather than a setting. The row passes other attributes on, so a settings
 * page can mark it for search.
 */
export function SettingsRow({
  label,
  description,
  children,
  sub = false,
  disabled = false,
  stacked = false,
  compact = false,
  leading,
  menu,
  menuLabel,
  className,
  ...props
}: SettingsRowProps) {
  return (
    <RowItem
      slotName="settings-row"
      multiline
      group={menu !== undefined}
      data-sub={sub || undefined}
      aria-disabled={disabled || undefined}
      {...props}
      className={cn(
        "grid gap-x-(--ui-row-gap) gap-y-1 overflow-hidden",
        sub && "pl-[calc(var(--ui-row-inset)+var(--spacing)*4)]",
        stacked
          ? "grid-cols-[minmax(0,1fr)]"
          : compact
            ? "grid-cols-[minmax(0,1fr)_auto]"
            : "grid-cols-[minmax(0,1fr)_auto] @max-[24rem]/settings:grid-cols-[minmax(0,1fr)]",
        "transition-colors duration-700 data-[flash=true]:bg-control-hover data-[flash=true]:duration-0",
        className,
      )}
    >
      <div
        className={cn(
          "flex min-w-0 items-center gap-(--ui-row-gap)",
          disabled && "opacity-45",
        )}
      >
        {leading}
        <div className="grid min-w-0 gap-px">
          <span className="min-w-0 break-words text-control text-cream [overflow-wrap:anywhere]">
            {label}
          </span>
          {description ? (
            <span className="min-w-0 break-words text-meta text-cream-muted [overflow-wrap:anywhere]">
              {description}
            </span>
          ) : null}
        </div>
      </div>
      {children !== undefined || menu !== undefined ? (
        <div
          data-slot="settings-row-control"
          className={cn(
            "flex min-w-0 shrink-0 items-center gap-(--ui-row-gap)",
            stacked ? "justify-start" : compact ? "justify-end" : "justify-end @max-[24rem]/settings:justify-start",
            disabled && "opacity-45",
          )}
        >
          {children}
          {menu !== undefined ? (
            <RowActions label={menuLabel ?? `${label} actions`}>{menu}</RowActions>
          ) : null}
        </div>
      ) : null}
    </RowItem>
  );
}
