import type { ReactNode } from "react";
import { ArrowUpRight, PinOff } from "lucide-react";

import { cn } from "../../class_names";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { OverflowFadeText } from "../../layout/OverflowFadeText";

/**
 * One pinned message inside a side panel: elevated hairline card with a compact author + timestamp
 * header, readable body, and a quiet action bar to jump to the message or unpin it.
 */
export function PinnedMessageCard(props: {
  avatar: ReactNode;
  name: string;
  time: string;
  dateTime?: string;
  onJump?: () => void;
  onUnpin?: () => void;
  className?: string;
  children: ReactNode;
}) {
  const hasFooter = Boolean(props.onJump || props.onUnpin);
  return (
    <article
      className={cn(
        "group rounded-xl border border-charcoal-border bg-charcoal-card/70 p-3 transition-colors hover:border-charcoal-border-strong hover:bg-charcoal-card",
        props.className,
      )}
    >
      <div className="flex items-center gap-2">
        <span className="inline-flex shrink-0">{props.avatar}</span>
        <OverflowFadeText className="min-w-0 flex-1 text-meta font-semibold text-cream-bright">
          {props.name}
        </OverflowFadeText>
        <time
          dateTime={props.dateTime}
          className="shrink-0 text-caption tabular-nums text-cream-muted"
        >
          {props.time}
        </time>
      </div>
      <div className="mt-2 min-w-0 text-control leading-relaxed text-cream">{props.children}</div>
      {hasFooter ? (
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-charcoal-border/70 pt-2">
          {props.onJump ? (
            <Button size="sm" variant="quiet" iconEnd={ArrowUpRight} onClick={props.onJump}>
              Jump to message
            </Button>
          ) : (
            <span />
          )}
          {props.onUnpin ? (
            <IconButton label="Unpin message" variant="quiet" onClick={props.onUnpin}>
              <PinOff />
            </IconButton>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

/**
 * Scrollable stack of `PinnedMessageCard`s inside the Pinned messages side panel.
 */
export function PinnedMessageList(props: { label?: string; children: ReactNode }) {
  return (
    <section
      aria-label={props.label ?? "Pinned messages"}
      className="misty-scrollbar-flush misty-scrollbar-stable flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3"
    >
      {props.children}
    </section>
  );
}
