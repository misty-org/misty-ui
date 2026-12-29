import { Check, X } from "lucide-react";
import { cn } from "../class_names";
import { Tooltip } from "../overlays/Tooltip";

/**
 * The states an item can show with a mark: an agent's run, something new to read, or a connection
 * that is up (`online`).
 */
export type StateMarkKind =
  "working" | "waiting" | "results" | "unread" | "done" | "failed" | "online";

export type StateMarkProps = {
  kind: StateMarkKind;
  /**
   * The mark's tooltip and accessible name, such as "Failed: the key was refused". Defaults to
   * the state's own words ("Working", "Waiting for you", "Unread", "Done", "Failed"…).
   */
  label?: string;
  /** Layout only: margins or placement. */
  className?: string;
};

const defaultLabel: Record<StateMarkKind, string> = {
  working: "Working",
  waiting: "Waiting for you",
  results: "New results",
  unread: "Unread",
  done: "Done",
  failed: "Failed",
  online: "Connected",
};

/**
 * The one mark for an item's state, the same wherever it shows: a blue dot that breathes while an
 * agent works (never a spinner), an amber dot while it waits on the person, a green dot while it
 * has results the person hasn't seen (`results`), a neutral dot for unread, a green check when
 * done, a red cross when it failed, and a green dot while a connection is up. Each names itself in
 * Misty's tooltip. It sits in a tag's box, the width of a one-digit `CountMark`, so at a row's end
 * a dot and a count share one center down a column of rows.
 *
 * A mark is a state, never a number: how many messages wait is a `CountMark`, and the two never
 * stand in for each other. A row that rolls up several things (an agent over its threads) shows the
 * most pressing state among them: waiting, then working, then results.
 *
 * `<StateMark kind="failed" label="Failed: out of credits" />`
 */
export function StateMark({ kind, label, className }: StateMarkProps) {
  const name = label || defaultLabel[kind];
  return (
    <Tooltip content={name}>
      <span
        role="img"
        aria-label={name}
        data-slot="state-mark"
        data-state={kind}
        className={cn("grid size-(--ui-tag-size) shrink-0 place-items-center", markTone[kind], className)}
      >
        {kind === "working" ||
        kind === "waiting" ||
        kind === "results" ||
        kind === "unread" ||
        kind === "online" ? (
          <span aria-hidden="true" className={cn("size-2 rounded-full", dotTone[kind])} />
        ) : null}
        {kind === "done" ? <Check aria-hidden="true" className="size-(--ui-icon-detail)" /> : null}
        {kind === "failed" ? <X aria-hidden="true" className="size-(--ui-icon-detail)" /> : null}
      </span>
    </Tooltip>
  );
}

const markTone: Record<StateMarkKind, string> = {
  working: "",
  waiting: "",
  results: "",
  unread: "",
  done: "text-state-done",
  failed: "text-state-failed",
  online: "",
};

const dotTone = {
  working:
    "bg-[var(--tone-working)] animate-[misty-breathe_1.6s_ease-in-out_infinite] motion-reduce:animate-none",
  waiting: "bg-state-waiting",
  results: "bg-state-done",
  unread: "bg-cream",
  online: "bg-state-done",
} as const;
