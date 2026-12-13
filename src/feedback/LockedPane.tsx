import { Fragment, type ReactNode } from "react";
import { Text } from "../display/Text";
import { Mark } from "../icons/Mark";

/**
 * A pane that can't be used until the person does one thing, such as signing in to the engine an
 * agent's channel runs on. It hides what is under it completely, which stays in place and out of reach, and one
 * title with its button stands in the middle: `marks` (ids from the marks registry, such as
 * `misty` and `engine:claude`) stand bare in a row over the title, joined by a line a packet with a trail
 * crosses and another returns along, a connection being made, the title says what to do, and the
 * button (`children`) does it. It fills its positioned parent, so put it last inside the pane it
 * locks. Not for an empty or failed pane, which is `EmptyState` or `ErrorState`.
 */
export function LockedPane(props: { title: string; marks?: readonly string[]; children?: ReactNode }) {
  return (
    <div
      data-slot="locked-pane"
      className="absolute inset-0 grid place-items-center bg-charcoal-bg"
    >
      <div className="flex w-full min-w-0 max-w-md flex-col items-center gap-5 px-6">
        {props.marks?.length ? (
          <div className="flex items-center gap-4">
            {props.marks.map((id, index) => (
              <Fragment key={id}>
                {index > 0 ? <Connection /> : null}
                <Mark of={id} size={45} />
              </Fragment>
            ))}
          </div>
        ) : null}
        <Text size="title" weight="semibold" tone="bright" wrap className="text-center">
          {props.title}
        </Text>
        {props.children}
      </div>
    </div>
  );
}

/** A packet with a trail that crosses between two marks over a dashed line, and another that comes back: the link being made. */
function Connection() {
  return (
    <span aria-hidden className="relative block h-2 w-18">
      <span className="absolute inset-x-0 top-1/2 border-t border-dashed border-[var(--misty-theme-border-strong)]" />
      <span className="absolute top-1/2 flex -translate-x-[calc(100%-4px)] -translate-y-1/2 items-center opacity-0 animate-[misty-link-forward_2.4s_ease-in-out_infinite] motion-reduce:hidden">
        <span className="h-0.5 w-6 bg-gradient-to-r from-transparent to-[var(--misty-theme-text-bright)]" />
        <span className="size-2 rounded-full bg-[var(--misty-theme-text-bright)]" />
      </span>
      <span className="absolute top-1/2 flex -translate-x-1 -translate-y-1/2 items-center opacity-0 animate-[misty-link-back_2.4s_ease-in-out_infinite] motion-reduce:hidden">
        <span className="size-2 rounded-full bg-[var(--misty-theme-text-bright)]" />
        <span className="h-0.5 w-6 bg-gradient-to-l from-transparent to-[var(--misty-theme-text-bright)]" />
      </span>
    </span>
  );
}
