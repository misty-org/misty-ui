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

const ring = { cx: 9, cy: 9, r: 6.8, fill: "none", strokeWidth: 1.25 } as const;
const stroke = { fill: "none", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function StatusGlyph({ status }: { status: TaskStatus }) {
  if (status === "backlog")
    return <circle {...ring} strokeDasharray="2.1 2.2" className="stroke-cream-muted" />;
  if (status === "todo") return <circle {...ring} className="stroke-cream-muted" />;
  if (status === "in_progress")
    return (
      <>
        <circle {...ring} className="stroke-state-working" />
        <path d="M9 5.8 A3.2 3.2 0 0 1 9 12.2 Z" className="fill-state-working" />
      </>
    );
  if (status === "in_review")
    return (
      <>
        <circle {...ring} className="stroke-state-waiting" />
        <path d="M9 9 L9 5.8 A3.2 3.2 0 1 1 5.8 9 Z" className="fill-state-waiting" />
      </>
    );
  const done = status === "done";
  return (
    <>
      <circle {...ring} className={done ? "stroke-state-done" : "stroke-cream-muted"} />
      <path
        {...stroke}
        d={done ? "m6.2 9.1 2 2 3.7-4" : "m6.7 6.7 4.6 4.6M11.3 6.7l-4.6 4.6"}
        className={done ? "stroke-state-done" : "stroke-cream-muted"}
      />
    </>
  );
}

/**
 * Where a task stands, as Linear marks it, in the 18px glyph box: a dashed ring in the muted text
 * for the backlog, a plain ring for todo, a ring with a small half disc in the working tone while
 * it is in progress, a small three-quarter disc in the waiting tone while it is in review, a ring
 * with a check in the done tone once done, and a ring with a cross in the muted text once
 * canceled. Every mark is a thin ring and a light stroke, never a solid disc, so a column of them
 * stays quiet. It names itself in Misty's tooltip
 * ("In progress"); `bare` draws it alone where its words stand beside it, as in a status menu.
 *
 * Only for a task's status. An agent's or a run's state is a `StateMark`, and a step in a run's
 * checklist a step marker.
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
  { x: 3.8, y: 10.4, height: 4.1 },
  { x: 7.9, y: 7.4, height: 7.1 },
  { x: 12, y: 4.4, height: 10.1 },
] as const;

const barsFilled: Record<Exclude<TaskPriority, "urgent" | "none">, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

const priorityBarFill: Record<Exclude<TaskPriority, "urgent" | "none">, string> = {
  high: "fill-tone-orange",
  medium: "fill-tone-amber",
  low: "fill-cream-muted",
};

function PriorityGlyph({ priority }: { priority: TaskPriority }) {
  if (priority === "urgent")
    return (
      <>
        <rect x="3" y="3" width="12" height="12" rx="3.5" fill="none" strokeWidth="1.25" className="stroke-tone-red" />
        <path d="M9 6.2v3.3" {...stroke} className="stroke-tone-red" />
        <circle cx="9" cy="11.7" r="0.85" className="fill-tone-red" />
      </>
    );
  if (priority === "none")
    return (
      <path
        d="M3.6 9h1.9M8.05 9h1.9M12.5 9h1.9"
        fill="none"
        strokeWidth="1.3"
        strokeLinecap="round"
        className="stroke-cream-muted"
      />
    );
  const filled = barsFilled[priority];
  const barTone = priorityBarFill[priority];
  return (
    <>
      {bars.map((bar, index) => (
        <rect
          key={bar.x}
          x={bar.x}
          y={bar.y}
          width="2.1"
          height={bar.height}
          rx="1"
          className={index < filled ? barTone : "fill-charcoal-border-strong"}
        />
      ))}
    </>
  );
}

/**
 * How much a task matters, as Linear marks it, in the 18px glyph box: urgent as an outlined
 * rounded square with a "!" in red, high as three orange bars, medium as two amber bars, low as
 * one muted bar (unfilled bars in the strong border tone), and no priority as three short dashes.
 * It names itself in Misty's tooltip ("High"); `bare` draws it alone where its words stand beside
 * it, as in a priority menu.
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
        "inline-block shrink-0 rounded-full border border-dashed border-cream-muted",
        size === "glyph" ? "size-4" : "size-5",
        className,
      )}
    />
  );
  return bare ? face : <Tooltip content={label}>{face}</Tooltip>;
}
