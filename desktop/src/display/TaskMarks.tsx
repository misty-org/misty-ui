import * as React from "react";
import { cn } from "../classNames";
import { Tooltip } from "../overlays/Tooltip";
import { priorityBars, priorityBarsFilled, taskMarkPaths } from "@misty-ui/shared/display/taskMarkShapes";
import { taskPriorityName, taskStatusName, type TaskPriority, type TaskStatus } from "@misty-ui/shared/display/taskWords";

export {
  taskPriorities,
  taskPriorityName,
  taskStatuses,
  taskStatusName,
  type TaskPriority,
  type TaskStatus,
} from "@misty-ui/shared/display/taskWords";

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
  if (status === "triage")
    return (
      <>
        <circle {...ring} className="stroke-state-waiting" />
        <path {...stroke} d={taskMarkPaths.triage} className="stroke-state-waiting" />
      </>
    );
  if (status === "backlog")
    return <circle {...ring} strokeDasharray="2.1 2.2" className="stroke-cream-muted" />;
  if (status === "todo") return <circle {...ring} className="stroke-cream-muted" />;
  if (status === "in_progress")
    return (
      <>
        <circle {...ring} className="stroke-state-working" />
        <path d={taskMarkPaths.inProgress} className="fill-state-working" />
      </>
    );
  if (status === "in_review")
    return (
      <>
        <circle {...ring} className="stroke-state-waiting" />
        <path d={taskMarkPaths.inReview} className="fill-state-waiting" />
      </>
    );
  const done = status === "done";
  return (
    <>
      <circle {...ring} className={done ? "stroke-state-done" : "stroke-cream-muted"} />
      <path
        {...stroke}
        d={done ? taskMarkPaths.done : taskMarkPaths.canceled}
        className={done ? "stroke-state-done" : "stroke-cream-muted"}
      />
    </>
  );
}

/**
 * Where a task stands, as Linear marks it, in the 18px glyph box: a ring with arrows both ways in
 * the waiting tone while a team has yet to take it (triage), a dashed ring in the muted text for the
 * backlog, a plain ring for todo, a ring with a small half disc in the working tone while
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
      name={label ?? taskStatusName(status)}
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
        <path d={taskMarkPaths.urgent} {...stroke} className="stroke-tone-red" />
        <circle cx="9" cy="11.7" r="0.85" className="fill-tone-red" />
      </>
    );
  if (priority === "none")
    return (
      <path
        d={taskMarkPaths.none}
        fill="none"
        strokeWidth="1.3"
        strokeLinecap="round"
        className="stroke-cream-muted"
      />
    );
  const filled = priorityBarsFilled[priority];
  const barTone = priorityBarFill[priority];
  return (
    <>
      {priorityBars.map((bar, index) => (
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
      name={label ?? taskPriorityName(priority)}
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
