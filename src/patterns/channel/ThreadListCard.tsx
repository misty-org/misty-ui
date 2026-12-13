import type { ReactNode } from "react";
import { Plus } from "lucide-react";

import { SwipeRow, SwipeTray, type SwipeActions } from "../../controls/SwipeRow";
import { useTouch } from "../../lib/FormFactor";
import { cn } from "../../class_names";
import { Button } from "../../controls/Button";
import { StateMark } from "../../display/StateMark";
import type { RowState } from "../../display/ListRow";
import { useNow } from "../../hooks/use_now";
import { OverflowFadeText } from "../../layout/OverflowFadeText";

function shortAge(at: Date | string | number, now: number): string {
  const ms = at instanceof Date ? at.getTime() : typeof at === "number" ? at : Date.parse(at);
  if (!Number.isFinite(ms)) return "";
  const diff = Math.max(0, now - ms);
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(ms));
}

/**
 * Full-width `+ New thread` action bar placed below the Threads panel header so creating a thread
 * is cleanly separated from the panel's close button.
 */
export function ThreadNewButton(props: { label?: string; onClick: () => void }) {
  return (
    <div className="shrink-0 px-3 pt-3 pb-1.5">
      <Button
        variant="secondary"
        icon={Plus}
        className="w-full justify-center"
        onClick={props.onClick}
      >
        {props.label ?? "New thread"}
      </Button>
    </div>
  );
}

/**
 * One thread item inside the Threads side panel: structured hairline card with title, optional
 * privacy/lock badge, quiet subtitle, live state or timestamp, and an optional trailing action
 * trigger (such as a `⋯` menu for Rename and Delete). On a touch screen the trigger sits in the
 * card's trailing side, revealed by a sideways swipe with any `swipe` actions.
 */
export function ThreadListCard(props: {
  title: string;
  badge?: ReactNode;
  subtitle?: string;
  selected?: boolean;
  state?: RowState;
  actions?: ReactNode;
  swipe?: SwipeActions;
  onOpen: () => void;
}) {
  const { title, badge, subtitle, selected = false, state, actions, swipe, onOpen } = props;
  const touch = useTouch();
  const now = useNow();
  const trailingState =
    state && state.kind !== "time" && state.kind !== "none" ? (
      <StateMark kind={state.kind} label={state.label} />
    ) : state?.kind === "time" ? (
      <span className="shrink-0 text-caption tabular-nums text-cream-muted">
        {shortAge(state.at, now)}
      </span>
    ) : null;

  if (touch && (actions || swipe)) {
    return (
      <SwipeRow leading={swipe?.leading} trailing={swipe?.trailing} className="rounded-xl">
        <ThreadListCard
          title={title}
          badge={badge}
          subtitle={subtitle}
          selected={selected}
          state={state}
          onOpen={onOpen}
        />
        {actions ? <SwipeTray>{actions}</SwipeTray> : null}
      </SwipeRow>
    );
  }

  return (
    <div
      data-selected={selected ? "true" : undefined}
      className={cn(
        "group relative flex items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors",
        selected
          ? "border-charcoal-border-strong bg-charcoal-card"
          : "border-transparent hover:border-charcoal-border hover:bg-charcoal-card/60",
      )}
    >
      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-1 flex-col text-left after:absolute after:inset-0 after:content-['']"
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <OverflowFadeText
            className={cn(
              "min-w-0 text-control font-medium",
              selected ? "text-cream-bright" : "text-cream",
            )}
          >
            {title}
          </OverflowFadeText>
          {badge ? <span className="inline-flex shrink-0 text-cream-muted">{badge}</span> : null}
        </span>
        {subtitle ? (
          <OverflowFadeText className="mt-0.5 min-w-0 text-meta text-cream-muted">
            {subtitle}
          </OverflowFadeText>
        ) : null}
      </button>
      {trailingState ? (
        <span
          className={cn(
            "relative z-10 flex shrink-0 items-center",
            actions ? "group-hover:hidden group-focus-within:hidden" : undefined,
          )}
        >
          {trailingState}
        </span>
      ) : null}
      {actions ? (
        <span
          className={cn(
            "relative z-10 flex shrink-0 items-center",
            trailingState
              ? "hidden group-hover:flex group-focus-within:flex has-[[aria-expanded=true]]:flex"
              : "opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 has-[[aria-expanded=true]]:opacity-100",
          )}
        >
          {actions}
        </span>
      ) : null}
    </div>
  );
}
