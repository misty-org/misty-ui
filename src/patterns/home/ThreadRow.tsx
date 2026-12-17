import type * as React from "react";
import { Children, type ReactNode } from "react";

import { cn } from "../../class_names";
import { SwipeRow, type SwipeActions } from "../../controls/SwipeRow";
import { formatRowTime } from "../../display/ListRow";
import { rowShape, rowShapeTwoLine } from "../../display/row_shape";
import { StateMark, type StateMarkKind } from "../../display/StateMark";
import { useNow } from "../../hooks/use_now";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { useTouch } from "../../lib/FormFactor";
import { RowActions } from "../../overlays/RowActions";

export interface ThreadRowProps {
  /** Its agent's face: an `AgentFace` at `xs`. */
  face: ReactNode;
  /** The thread's title, or its channel's name for a channel's main thread or a channel row. */
  title: string;
  /**
   * One quiet line about it in plain words ("#design, run by Ana on MacBook Pro"). The row grows
   * to two lines.
   */
  line?: string;
  /** For compact project folders, keep the agent and channel alongside the title. */
  inlineDetail?: string;
  /** Something in it the person hasn't read: the title turns bright. */
  unread?: boolean;
  /** The one state at its end (working, waiting, results, failed…), as a `StateMark`. */
  state?: StateMarkKind;
  /** The state's tooltip and accessible name, such as "Needs your approval". */
  stateLabel?: string;
  /** When it last moved, shown at its end while it has no `state`. */
  at?: Date | string | number;
  /** The open thread: a neutral fill. */
  selected?: boolean;
  /** Opens the thread. */
  onOpen?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /** The effective keyboard hint when the list’s jump modifier is held. */
  jumpHint?: ReactNode;
  /** Its actions as menu rows, from a ⋯ that takes the end mark's place on hover and a right-click. */
  menu?: ReactNode | (() => ReactNode);
  /** The ⋯'s name. Defaults to "Actions for {title}". */
  menuLabel?: string;
  /** Keep actions visible beside status in a management list without relying on hover. */
  showActions?: boolean;
  /** On a touch screen, the actions a sideways swipe reveals (Pin, Mark as read). */
  swipe?: SwipeActions;
  /** Layout only. */
  className?: string;
}

function ThreadTime({ at }: { at: Date | string | number }) {
  const reference = useNow();
  const date = at instanceof Date ? at : new Date(at);
  if (Number.isNaN(date.getTime())) return null;
  return (
    <time
      dateTime={date.toISOString()}
      className="whitespace-nowrap text-meta tabular-nums text-cream-muted"
    >
      {formatRowTime(date, reference)}
    </time>
  );
}

/**
 * One agent thread in a list on a home, as T3 Code lists them: its agent's face (an `AgentFace`
 * at `xs`), its title (bright while something in it is unread), one quiet line under it (`line`:
 * where it is, who runs it and on which computer), and one mark at its end: its state as a
 * `StateMark` (waiting on the person, working, new results, failed), else the time it last moved.
 * With a `menu`, a ⋯ takes that mark's place on hover and focus and the same menu opens on a
 * right-click. 36px, or 54px with its line. A channel on a home is the same row with the
 * channel's name and its most pressing state, its open threads under it in a `ThreadBranch`. Not
 * for the sidebar, whose rows are `NavRow`s, nor for a plain list of things, which is `ListRow`.
 * On a touch screen its `swipe` actions sit behind a sideways swipe.
 */
export function ThreadRow({
  face,
  title,
  line,
  inlineDetail,
  unread = false,
  state,
  stateLabel,
  at,
  selected = false,
  onOpen,
  jumpHint,
  menu,
  menuLabel,
  showActions = false,
  swipe,
  className,
}: ThreadRowProps) {
  const touch = useTouch();
  const hasMenu = menu !== undefined && menu !== null && menu !== false;
  const hasMark = Boolean(state) || at !== undefined;
  const row = (
    <div
      data-slot="thread-row"
      data-touch-row={touch ? "" : undefined}
      data-selected={selected || undefined}
      data-two-line={line ? true : undefined}
      className={cn(
        "group/row relative",
        line ? rowShapeTwoLine : rowShape,
        "text-control text-cream transition-colors",
        "hover:bg-control-hover has-[:focus-visible]:bg-control-hover",
        "data-[selected]:bg-control-active",
        className,
      )}
    >
      <button
        type="button"
        onClick={onOpen}
        disabled={!onOpen}
        aria-current={selected ? "true" : undefined}
        aria-label={
          line || inlineDetail ? `${title}, ${line || inlineDetail}` : undefined
        }
        data-slot="thread-row-open"
        className={cn(
          "flex min-w-0 flex-1 cursor-pointer items-center gap-2 self-stretch text-left outline-none disabled:cursor-default",
          "after:absolute after:inset-0 after:rounded-md after:content-['']",
        )}
      >
        <span className="flex shrink-0">{face}</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <OverflowFadeText
            className={cn(
              "min-w-0",
              unread || selected ? "text-cream-bright" : "text-cream",
            )}
          >
            {title}
          </OverflowFadeText>
          {line ? (
            <OverflowFadeText className="min-w-0 text-meta text-cream-muted">
              {line}
            </OverflowFadeText>
          ) : null}
        </span>
        {!line && inlineDetail && (
          <OverflowFadeText className="min-w-0 max-w-2/5 text-meta text-cream-muted">
            {inlineDetail}
          </OverflowFadeText>
        )}
      </button>
      {jumpHint}
      {hasMark || hasMenu ? (
        <span
          data-slot="thread-row-end"
          className={cn(
            "relative h-6 min-w-6 shrink-0",
            showActions
              ? "flex items-center gap-1"
              : "grid place-items-center [&>*]:col-start-1 [&>*]:row-start-1",
          )}
        >
          {hasMark ? (
            <span
              className={cn(
                "flex items-center justify-end",
                hasMenu &&
                  !showActions && [
                    "group-hover/row:invisible group-focus-within/row:invisible",
                    "group-has-[[data-state=open]]/row:invisible group-has-[[data-context-open]]/row:invisible",
                  ],
              )}
            >
              {state ? (
                <StateMark kind={state} label={stateLabel} />
              ) : at !== undefined ? (
                <ThreadTime at={at} />
              ) : null}
            </span>
          ) : null}
          {hasMenu ? (
            <span
              className={cn(
                "flex items-center justify-end transition-opacity",
                !showActions && "opacity-0",
                "group-hover/row:opacity-100 group-focus-within/row:opacity-100",
                "has-[[data-state=open]]:opacity-100 has-[[data-context-open]]:opacity-100",
              )}
            >
              <RowActions
                label={menuLabel ?? `Actions for ${title}`}
                className={showActions ? "opacity-100" : undefined}
              >
                {menu}
              </RowActions>
            </span>
          ) : null}
        </span>
      ) : null}
    </div>
  );
  if (!touch || !swipe) return row;
  return (
    <SwipeRow leading={swipe.leading} trailing={swipe.trailing}>
      {row}
    </SwipeRow>
  );
}

/**
 * The threads that belong to the row above them (a channel's open threads under its `ThreadRow`
 * on a home): set in under it beside one straight hairline that runs down from under the parent's
 * face, past every row, ending with the last one, as a `NavBranch` sets a thread under its agent
 * in the sidebar and `MemberAgents` sets agents under their member. Put it right after the parent
 * row; its rows are `ThreadRow`s. With no rows it draws nothing.
 */
export function ThreadBranch({
  label,
  children,
}: {
  label?: string;
  children?: ReactNode;
}) {
  const rows = Children.toArray(children).filter(Boolean);
  if (!rows.length) return null;
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="thread-branch"
      className="ms-4.5 grid gap-0.5 border-s-[length:var(--hairline)] border-charcoal-border ps-1.5"
    >
      {rows}
    </div>
  );
}
