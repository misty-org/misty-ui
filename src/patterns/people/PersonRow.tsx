import type { ReactNode } from "react";

import { cn } from "../../class_names";
import { Pressable } from "../../controls/Pressable";
import { RowTools } from "../../controls/RowTools";
import { RowItem } from "../../display/RowItem";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { RowActions } from "../../overlays/RowActions";
import { SwipeRow, type SwipeActions } from "../../controls/SwipeRow";
import { useTouch } from "../../lib/FormFactor";

export interface PersonRowProps {
  /** Their face: an Avatar at the default size in a `PresenceFace`. */
  face: ReactNode;
  name: string;
  /**
   * One quiet line about them now, said in plain words: their own status, where they are ("In
   * Lounge in Weekend build"), what their agent is doing, or a request's state.
   */
  line?: string;
  /** Offline: the row dims until it is hovered. */
  away?: boolean;
  /** Opens them, or picks them for a profile shown beside the list. */
  onOpen?: () => void;
  /** The one picked in the list, such as the person whose profile is open beside it: the pressed wash. */
  selected?: boolean;
  /**
   * Buttons that always show at the row's end, for something waiting on the person (Approve and
   * Refuse on a request to join): labeled `Button`s at `sm`.
   */
  actions?: ReactNode;
  /** IconButtons shown at the row's end while it is hovered (Message, Call). */
  tools?: ReactNode;
  /** The rows of its ⋯ menu, also opened by a right-click; its name is "`name` actions". */
  menu?: ReactNode;
  /**
   * On a touch screen, actions a sideways swipe reveals; the row's `tools` join its trailing side
   * on their own.
   */
  swipe?: SwipeActions;
  /** Layout only. */
  className?: string;
}

/**
 * One person in a list of people, such as a Space's join requests or its people in its
 * Preferences: their face with its presence dot, their name,
 * and one quiet line about them under it, on a 54px row with no hairlines between rows. A request
 * keeps its answers in view (`actions`); otherwise the row's buttons show on hover (`tools`) before
 * one ⋯ (`menu`). A list of them sits straight on the page under a SectionHeading per group
 * (Requests, Online, Offline), with no fill behind the rows. A Space's
 * member list beside a channel is `MemberRow`.
 */
export function PersonRow({
  face,
  name,
  line,
  away = false,
  onOpen,
  selected = false,
  actions,
  tools,
  menu,
  swipe,
  className,
}: PersonRowProps) {
  const touch = useTouch();
  const row = (
    <RowItem
      slotName="person-row"
      multiline
      hover="control"
      selected={selected}
      touchRow={touch}
      className={cn(
        !selected && "has-[[data-state=open]]:bg-control-hover",
        away && "opacity-55 hover:opacity-100 has-[[data-state=open]]:opacity-100",
        className,
      )}
    >
      <Pressable
        className="flex min-w-0 flex-1 items-center gap-(--ui-row-gap) self-stretch text-left after:absolute after:inset-0 after:rounded-md after:content-['']"
        onClick={onOpen}
        disabled={!onOpen}
        aria-current={selected || undefined}
      >
        {face}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex min-w-0 items-center gap-1">
            <OverflowFadeText className="min-w-0 text-control font-medium text-cream-bright">
              {name}
            </OverflowFadeText>
          </span>
          {line ? (
            <OverflowFadeText className="min-w-0 text-meta text-cream-muted">{line}</OverflowFadeText>
          ) : null}
        </span>
      </Pressable>
      {actions ? <span className="relative flex shrink-0 items-center gap-1">{actions}</span> : null}
      {tools ? <RowTools reveal="hover">{tools}</RowTools> : null}
      {menu ? (
        <span className="relative flex shrink-0 items-center">
          <RowActions label={`${name} actions`}>{menu}</RowActions>
        </span>
      ) : null}
    </RowItem>
  );
  if (!touch || (!swipe && !tools)) return row;
  return (
    <SwipeRow leading={swipe?.leading} trailing={swipe?.trailing}>
      {row}
    </SwipeRow>
  );
}
