import { useEffect, useState } from "react";
import { cn } from "../class_names";
import { Button } from "../controls/Button";
import { Text } from "../display/Text";
import { Spinner } from "./Spinner";
import { ErrorState } from "./StateView";

export type PaneLoadingProps = {
  /** What is loading, for screen readers ("Loading messages", "Starting the terminal"). It is never shown. */
  label: string;
  /**
   * Sits in the flow instead of filling the pane: a section, a list under a loaded heading, a
   * dialog's body. It takes its own room above and below; don't wrap it in a sized box.
   */
  inline?: boolean;
  /** One line at a control's height, for a setting row whose value waits on a native check. */
  row?: boolean;
  /**
   * What is loading, by name, for the words shown when it fails or stalls: "the terminal",
   * "CyberChef" ("The terminal couldn't start", "CyberChef is taking a while").
   */
  what?: string;
  /** Why it couldn't load: shows the failed state in place of the spinner. */
  error?: string | Error | null;
  /** Starts it over, offered when it failed or has stalled. */
  onRetry?(): void;
  /**
   * After this long still waiting, it says so and offers Try again, so a wait that never ends never
   * leaves the person on a spinner forever. On by default (20 seconds) when there is `onRetry`;
   * `false` for a wait that may rightly take long.
   */
  stallAfterMs?: number | false;
  /** Layout only. */
  className?: string;
};

const message = (error: string | Error) => (typeof error === "string" ? error : error.message);
const opening = (what: string) => what.charAt(0).toUpperCase() + what.slice(1);

/**
 * Something loading whose shape isn't known until it is ready: one spinner in the middle of its
 * pane, shown only once the wait passes 300ms, so a quick load shows nothing at all. It is the one
 * loader for data whose layout depends on it (a chat's messages, a thread, a document or file
 * preview, a diff, an item's details) and for a tool getting ready (an editor's code, a terminal's
 * shell, a webview, an app, a live room, a native check).
 *
 * When the content can be drawn before the data arrives (rows, cards, settings rows, shelves, a
 * tree) it is a skeleton shaped like it instead (`SkeletonList`, `ListRowSkeleton`,
 * `CollectionSkeleton`, `ShelfSkeleton`).
 *
 * One loader per pane: never a spinner inside a skeleton or beside another. A part of a loaded
 * page that still waits takes `inline`, the same spinner sized to that part. With `error` it gives
 * way to the failed state, and with `onRetry` it offers Try again there and once the wait stalls.
 *
 * ```tsx
 * <PaneLoading label="Loading messages" />
 * <PaneLoading label="Starting the terminal" what="the terminal" error={startError} onRetry={restart} />
 * <PaneLoading label="Checking Claude Code" what="the check" row onRetry={refresh} />
 * ```
 */
function PaneLoading({
  label,
  inline = false,
  row = false,
  what,
  error,
  onRetry,
  stallAfterMs,
  className,
}: PaneLoadingProps) {
  const failed = Boolean(error);
  const stallAfter = stallAfterMs ?? (onRetry ? 20_000 : false);
  const [stalled, setStalled] = useState(false);
  useEffect(() => {
    setStalled(false);
    if (failed || stallAfter === false) return;
    const timer = window.setTimeout(() => setStalled(true), stallAfter);
    return () => window.clearTimeout(timer);
  }, [failed, stallAfter, label]);

  const subject = what ? opening(what) : "It";
  const retry = onRetry ? { label: "Try again", variant: "secondary" as const, onClick: onRetry } : undefined;

  if (row) {
    return (
      <span
        role={failed ? "alert" : "status"}
        aria-label={failed ? undefined : label}
        aria-busy={failed || stalled ? undefined : "true"}
        className={cn("inline-flex h-8 min-w-0 items-center gap-2", className)}
      >
        {failed || stalled ? (
          <>
            <Text size="meta" tone={failed ? "danger" : "muted"} className="min-w-0">
              {failed ? message(error!) : `${subject} is taking a while`}
            </Text>
            {retry ? (
              <Button type="button" size="sm" variant="quiet" onClick={retry.onClick}>
                {retry.label}
              </Button>
            ) : null}
          </>
        ) : (
          <span className="misty-appear-late inline-flex text-cream-muted">
            <Spinner label={false} size="sm" />
          </span>
        )}
      </span>
    );
  }

  if (failed)
    return <ErrorState inline={inline} title={`${subject} couldn't start`} line={message(error!)} action={retry} />;
  if (stalled)
    return (
      <ErrorState
        inline={inline}
        title={`${subject} is taking a while`}
        line={onRetry ? "It may still finish, or you can try again." : "It may still finish."}
        action={retry}
      />
    );
  return (
    <div
      data-slot="pane-loading"
      role="status"
      aria-label={label}
      aria-busy="true"
      className={cn(
        "misty-appear-late grid min-w-0 place-items-center text-cream-muted",
        inline ? "w-full py-12" : "size-full min-h-0 p-6",
        className,
      )}
    >
      <Spinner label={false} size={inline ? "default" : "lg"} />
    </div>
  );
}

export { PaneLoading };
