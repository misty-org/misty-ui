import { GitMerge, GitPullRequest, GitPullRequestClosed } from "lucide-react";
import * as React from "react";
import { cn } from "../class_names";
import { Tooltip } from "../overlays/Tooltip";

/** Where a task stands, in the order a task moves through them. */
export type TaskStatus = "backlog" | "todo" | "in_progress" | "in_review" | "done" | "canceled";

/** Every status, in its order: the order of a status menu, a list's groups and a board's columns. */
export const taskStatuses: ReadonlyArray<TaskStatus> = [
  "backlog",
  "todo",
  "in_progress",
  "in_review",
  "done",
  "canceled",
];

const statusNames: Record<TaskStatus, string> = {
  backlog: "Backlog",
  todo: "Todo",
  in_progress: "In progress",
  in_review: "In review",
  done: "Done",
  canceled: "Canceled",
};

/** A status's own words, for its menu row, its group's heading and its mark's tooltip. */
export function taskStatusName(status: TaskStatus): string {
  return statusNames[status];
}

/** How much a task matters, from the most pressing; `none` is a task nobody has ranked. */
export type TaskPriority = "urgent" | "high" | "medium" | "low" | "none";

/** Every priority, in its order: the order of a priority menu. */
export const taskPriorities: ReadonlyArray<TaskPriority> = ["urgent", "high", "medium", "low", "none"];

const priorityNames: Record<TaskPriority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
  none: "No priority",
};

/** A priority's own words, for its menu row and its mark's tooltip. */
export function taskPriorityName(priority: TaskPriority): string {
  return priorityNames[priority];
}

type MarkNaming = {
  /** The mark's tooltip and accessible name. Defaults to the value's own words. */
  label?: string;
  /**
   * Draws the mark alone, hidden from assistive technology and with no tooltip, where the words
   * beside it already name it: a menu row ("In progress"), a details value, a button's icon.
   */
  bare?: boolean;
  /** Layout only: margins or placement. */
  className?: string;
};

function Named({
  name,
  bare,
  slot,
  value,
  className,
  children,
}: {
  name: string;
  bare?: boolean;
  slot: string;
  value: string;
  className?: string;
  children: React.ReactNode;
}) {
  const box = (
    <span
      role={bare ? undefined : "img"}
      aria-label={bare ? undefined : name}
      aria-hidden={bare ? true : undefined}
      data-slot={slot}
      data-value={value}
      className={cn("inline-grid size-4 shrink-0 place-items-center", className)}
    >
      {children}
    </span>
  );
  return bare ? box : <Tooltip content={name}>{box}</Tooltip>;
}

const ring = { cx: 9, cy: 9, r: 6.6, fill: "none", strokeWidth: 1.6 } as const;

function StatusGlyph({ status }: { status: TaskStatus }) {
  const cut = React.useId();
  if (status === "backlog")
    return <circle {...ring} strokeDasharray="2.1 2.05" className="stroke-cream-muted" />;
  if (status === "todo") return <circle {...ring} className="stroke-cream-muted" />;
  if (status === "in_progress")
    return (
      <>
        <circle {...ring} className="stroke-state-working" />
        <path d="M9 5.1 A3.9 3.9 0 0 1 9 12.9 Z" className="fill-state-working" />
      </>
    );
  if (status === "in_review")
    return (
      <>
        <circle {...ring} className="stroke-state-waiting" />
        <path d="M9 9 L9 5.1 A3.9 3.9 0 1 1 5.1 9 Z" className="fill-state-waiting" />
      </>
    );
  const done = status === "done";
  return (
    <>
      <mask id={cut}>
        <rect width="18" height="18" fill="white" />
        <path
          d={done ? "m5.9 9.2 2.1 2.1 4.1-4.3" : "m6.6 6.6 4.8 4.8M11.4 6.6l-4.8 4.8"}
          fill="none"
          stroke="black"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </mask>
      <circle
        cx="9"
        cy="9"
        r="7.4"
        mask={`url(#${cut})`}
        className={done ? "fill-state-done" : "fill-cream-muted"}
      />
    </>
  );
}

/**
 * Where a task stands, as Linear marks it, in the 18px glyph box: a dashed ring in the muted text
 * for the backlog, a plain ring for todo, a ring half filled in the working tone while it is in
 * progress, three quarters filled in the waiting tone while it is in review, a filled check in the
 * done tone once done, and a filled cross in the muted text once canceled. The check and cross are
 * cut out of their disc, so the mark reads on any surface. It names itself in Misty's tooltip
 * ("In progress"); `bare` draws it alone where its words stand beside it, as in a status menu.
 *
 * Only for a task's status. An agent's or a run's state is a `StateMark`, and a step in a run's
 * checklist a `StepDot`.
 *
 * `<TaskStatusMark status="in_review" />`
 */
export function TaskStatusMark({ status, label, bare, className }: { status: TaskStatus } & MarkNaming) {
  return (
    <Named
      name={label ?? statusNames[status]}
      bare={bare}
      slot="task-status-mark"
      value={status}
      className={className}
    >
      <svg viewBox="0 0 18 18" aria-hidden="true" className="size-4">
        <StatusGlyph status={status} />
      </svg>
    </Named>
  );
}

const bars = [
  { x: 3.4, y: 10.4, height: 4.1 },
  { x: 7.7, y: 7.4, height: 7.1 },
  { x: 12, y: 4.4, height: 10.1 },
] as const;

const barsFilled: Record<Exclude<TaskPriority, "urgent" | "none">, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

function PriorityGlyph({ priority }: { priority: TaskPriority }) {
  const cut = React.useId();
  if (priority === "urgent")
    return (
      <>
        <mask id={cut}>
          <rect width="18" height="18" fill="white" />
          <path d="M9 5.6v4.1" stroke="black" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="9" cy="12.4" r="1.05" fill="black" />
        </mask>
        <rect x="2.5" y="2.5" width="13" height="13" rx="3.5" mask={`url(#${cut})`} className="fill-cream" />
      </>
    );
  if (priority === "none")
    return (
      <path
        d="M3.6 9h1.9M8.05 9h1.9M12.5 9h1.9"
        fill="none"
        strokeWidth="1.7"
        strokeLinecap="round"
        className="stroke-cream-muted"
      />
    );
  const filled = barsFilled[priority];
  return (
    <>
      {bars.map((bar, index) => (
        <rect
          key={bar.x}
          x={bar.x}
          y={bar.y}
          width="2.6"
          height={bar.height}
          rx="1"
          className={index < filled ? "fill-cream" : "fill-charcoal-border-strong"}
        />
      ))}
    </>
  );
}

/**
 * How much a task matters, as Linear marks it, in the 18px glyph box and in the neutral text
 * tones only: urgent as a filled rounded square with "!" cut out of it, high, medium and low as
 * three rising bars filled to their level (the rest in the strong edge's tone), and no priority
 * as three short dashes in the muted text. It names itself in Misty's tooltip ("High"); `bare`
 * draws it alone where its words stand beside it, as in a priority menu.
 *
 * Never colored: a task's priority is not a state, and amber or red stay with what waits or failed.
 *
 * `<PriorityMark priority="urgent" />`
 */
export function PriorityMark({ priority, label, bare, className }: { priority: TaskPriority } & MarkNaming) {
  return (
    <Named
      name={label ?? priorityNames[priority]}
      bare={bare}
      slot="priority-mark"
      value={priority}
      className={className}
    >
      <svg viewBox="0 0 18 18" aria-hidden="true" className="size-4">
        <PriorityGlyph priority={priority} />
      </svg>
    </Named>
  );
}

/** Where a pull request stands on its forge. */
export type PullRequestState = "open" | "merged" | "closed";

const pullRequestStateNames: Record<PullRequestState, string> = {
  open: "open",
  merged: "merged",
  closed: "closed",
};

/**
 * A pull request linked to something (a task, a thread), as its glyph and its number, in the meta
 * role with tabular numbers: an open one wears the Git added tone and a merged one the Git merged
 * tone, as its forge shows them; a closed one stays in the muted text. It names itself in Misty's tooltip ("Pull request 144, open"), or `label` when the caller
 * knows its title. `bare` leaves the tooltip off where the row says it in words, as in a task's
 * Work group. It is a mark, not a link: the row or card it sits in opens it.
 *
 * `<PullRequestMark number={144} state="open" />`
 */
export function PullRequestMark({
  number,
  state,
  label,
  bare,
  className,
}: {
  number: number;
  state: PullRequestState;
} & MarkNaming) {
  const name = label ?? `Pull request ${number}, ${pullRequestStateNames[state]}`;
  const Glyph = state === "merged" ? GitMerge : state === "closed" ? GitPullRequestClosed : GitPullRequest;
  const mark = (
    <span
      role={bare ? undefined : "img"}
      aria-label={bare ? undefined : name}
      aria-hidden={bare ? true : undefined}
      data-slot="pull-request-mark"
      data-state={state}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 text-meta tabular-nums text-cream-muted",
        className,
      )}
    >
      <Glyph aria-hidden="true" className={
          state === "open"
            ? "text-[var(--tone-added)]"
            : state === "merged"
              ? "text-[var(--tone-merged)]"
              : undefined
        } />
      <span>{number}</span>
    </span>
  );
  return bare ? mark : <Tooltip content={name}>{mark}</Tooltip>;
}

/**
 * The face of nobody: a dashed ring at a face's size, where a task's assignee would be while no
 * one has it. `size` is the Avatar size it stands in for (`glyph` in a button or a menu row, `xs`
 * in a row or on a card). It names itself "No one" in Misty's tooltip; `bare` draws it alone where
 * the words beside it say so (an Assignee button). Someone's face is an `Avatar` or `AgentFace`.
 */
export function UnassignedFace({
  size = "xs",
  label = "No one",
  bare,
  className,
}: {
  size?: "glyph" | "xs";
} & MarkNaming) {
  const face = (
    <span
      role={bare ? undefined : "img"}
      aria-label={bare ? undefined : label}
      aria-hidden={bare ? true : undefined}
      data-slot="unassigned-face"
      className={cn(
        "inline-block shrink-0 rounded-full border border-dashed border-charcoal-border-strong",
        size === "glyph" ? "size-4" : "size-5",
        className,
      )}
    />
  );
  return bare ? face : <Tooltip content={label}>{face}</Tooltip>;
}
