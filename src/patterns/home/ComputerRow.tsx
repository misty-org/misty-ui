import { Children, type ReactNode } from "react";

import { cn } from "../../class_names";
import { rowShape, rowShapeTwoLine } from "../../display/row_shape";
import { StateMark } from "../../display/StateMark";
import { deviceIcons, type DevicePlatform } from "../../icons/app_icons";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { useTouch } from "../../lib/FormFactor";
import { RowActions } from "../../overlays/RowActions";

export interface ComputerRowProps {
  /** What it is, which picks its glyph from `deviceIcons`. */
  platform: DevicePlatform;
  /** Its name, as the person named it ("MacBook Pro"). */
  name: string;
  /** One quiet line about it in plain words ("Main computer", "3 runs", "Asleep"). */
  line?: string;
  /** Not connected now: no mark at its end, and the row dims until it is hovered. */
  asleep?: boolean;
  /** The mark's tooltip while it is online. Defaults to "Online". */
  onlineLabel?: string;
  /** Opens it. */
  onOpen?: () => void;
  /** The one picked: a neutral fill. */
  selected?: boolean;
  /** Its actions as menu rows, from a ⋯ that takes the mark's place on hover and a right-click. */
  menu?: ReactNode | (() => ReactNode);
  /** The ⋯'s name. Defaults to "Actions for {name}". */
  menuLabel?: string;
  /**
   * What runs on it, set in under it beside one straight hairline from under its glyph: its runs
   * as `MemberAgentRow`s, its worktrees as `ListRow`s, its terminals.
   */
  children?: ReactNode;
  /** Layout only. */
  className?: string;
}

/**
 * One computer on a home: its platform's glyph (`deviceIcons`), its name, one quiet line about it
 * (whether it is the person's main computer, how many runs it holds, that it is asleep) and, at
 * its end, the `online` StateMark while it is connected, nothing while it is asleep. An asleep
 * computer dims as an offline person's `PersonRow` does. What runs on it goes under it as its
 * `children`, beside one straight hairline from under its glyph, as `MemberAgents` sets agents
 * under their member. With a `menu`, a ⋯ takes the mark's place on hover and the same menu opens
 * on a right-click. 36px, or 54px with its line. A list of the person's own devices to manage
 * (Settings' sessions) is a `SettingsRow` instead.
 */
export function ComputerRow({
  platform,
  name,
  line,
  asleep = false,
  onlineLabel,
  onOpen,
  selected = false,
  menu,
  menuLabel,
  children,
  className,
}: ComputerRowProps) {
  const touch = useTouch();
  const Icon = deviceIcons[platform];
  const hasMenu = menu !== undefined && menu !== null && menu !== false;
  const rows = Children.toArray(children).filter(Boolean);
  return (
    <div data-slot="computer" className={cn("grid gap-0.5", className)}>
      <div
        data-slot="computer-row"
        data-touch-row={touch ? "" : undefined}
        data-selected={selected || undefined}
        className={cn(
          "group/row relative",
          line ? rowShapeTwoLine : rowShape,
          "text-control text-cream transition-colors",
          "hover:bg-control-hover has-[:focus-visible]:bg-control-hover",
          "data-[selected]:bg-control-active",
          asleep && "opacity-55 hover:opacity-100 has-[[data-state=open]]:opacity-100",
        )}
      >
        <button
          type="button"
          onClick={onOpen}
          disabled={!onOpen}
          aria-current={selected ? "true" : undefined}
          aria-label={line ? `${name}, ${line}` : undefined}
          className={cn(
            "flex min-w-0 flex-1 cursor-pointer items-center gap-2 self-stretch text-left outline-none disabled:cursor-default",
            "after:absolute after:inset-0 after:rounded-md after:content-['']",
          )}
        >
          <Icon aria-hidden="true" className="size-4 shrink-0 text-cream-muted" />
          <span className="flex min-w-0 flex-1 flex-col">
            <OverflowFadeText className="min-w-0">{name}</OverflowFadeText>
            {line ? (
              <OverflowFadeText className="min-w-0 text-meta text-cream-muted">{line}</OverflowFadeText>
            ) : null}
          </span>
        </button>
        {!asleep || hasMenu ? (
          <span className="relative grid h-6 min-w-6 shrink-0 place-items-center [&>*]:col-start-1 [&>*]:row-start-1">
            {!asleep ? (
              <span
                className={cn(
                  "flex items-center justify-end",
                  hasMenu && [
                    "group-hover/row:invisible group-focus-within/row:invisible",
                    "group-has-[[data-state=open]]/row:invisible group-has-[[data-context-open]]/row:invisible",
                  ],
                )}
              >
                <StateMark kind="online" label={onlineLabel ?? "Online"} />
              </span>
            ) : null}
            {hasMenu ? (
              <span
                className={cn(
                  "flex items-center justify-end opacity-0 transition-opacity",
                  "group-hover/row:opacity-100 group-focus-within/row:opacity-100",
                  "has-[[data-state=open]]:opacity-100 has-[[data-context-open]]:opacity-100",
                )}
              >
                <RowActions label={menuLabel ?? `Actions for ${name}`}>{menu}</RowActions>
              </span>
            ) : null}
          </span>
        ) : null}
      </div>
      {rows.length ? (
        <div
          role="group"
          aria-label={`On ${name}`}
          className="ms-4 grid gap-0.5 border-s-[length:var(--hairline)] border-charcoal-border ps-1.5"
        >
          {rows}
        </div>
      ) : null}
    </div>
  );
}
