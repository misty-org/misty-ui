import { ListTree } from "lucide-react";
import * as React from "react";
import { cn } from "../../class_names";
import { StateMark, type StateMarkKind } from "../../display/StateMark";
import { TagDots, type FinderTagMark } from "../../display/TagDot";
import {
  PriorityMark,
  PullRequestMark,
  TaskStatusMark,
  type PullRequestState,
  type TaskPriority,
  type TaskStatus,
} from "../../display/TaskMarks";
import { rowShape } from "../../display/row_shape";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { RowActions } from "../../overlays/RowActions";
import { Tooltip } from "../../overlays/Tooltip";

/** A task's subtasks: how many are done out of how many. */
export type TaskSubtasks = { done: number; total: number };

/** The pull request linked to a task. */
export type TaskPullRequest = { number: number; state: PullRequestState; label?: string };

/** The facts every task view shows the same way: a row, a card. */
export type TaskFacts = {
  /** The task's key, such as "HAR-35": muted, in tabular numbers. */
  taskKey: string;
  title: string;
  priority: TaskPriority;
  /** How many of its subtasks are done, shown as "2/4" after a subtask glyph. */
  subtasks?: TaskSubtasks;
  /** Its labels, as Finder tags: dots, each named in the tooltip. */
  labels?: ReadonlyArray<FinderTagMark>;
  pullRequest?: TaskPullRequest;
  /**
   * Who has it: their face at the `xs` size (an `Avatar` or `AgentFace`), or `UnassignedFace`
   * while no one does. Left out, nothing shows.
   */
  assignee?: React.ReactNode;
  /** When it is due, already written short ("Dec 5"), in the muted text. */
  due?: string;
  /**
   * A state that outranks the due date while it holds, such as the agent on it working
   * (`{ kind: "working" }`) or waiting on the person.
   */
  state?: { kind: StateMarkKind; label?: string };
  /** Opens the task. */
  onOpen?: () => void;
  /** The open task: a neutral fill. */
  selected?: boolean;
  /** The task's actions as MenuItems, from the ⋯ on hover and from a right-click. */
  menu?: React.ReactNode | (() => React.ReactNode);
  /** The ⋯ button's name. Defaults to "Actions for {taskKey}". */
  menuLabel?: string;
};

export type TaskRowProps = TaskFacts & {
  status: TaskStatus;
  /** Layout only. */
  className?: string;
} & Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "children" | "className">;

/** Whether a task is over, so its view goes quiet. */
export function taskIsClosed(status: TaskStatus | undefined) {
  return status === "done" || status === "canceled";
}

/** A task's subtasks as their glyph and "2/4", named in the tooltip. */
export function TaskSubtaskCount({ subtasks }: { subtasks: TaskSubtasks }) {
  const name = `${subtasks.done} of ${subtasks.total} subtasks done`;
  return (
    <Tooltip content={name}>
      <span
        role="img"
        aria-label={name}
        data-slot="task-subtasks"
        className="inline-flex shrink-0 items-center gap-1 text-meta tabular-nums text-cream-muted"
      >
        <ListTree aria-hidden="true" />
        <span>{`${subtasks.done}/${subtasks.total}`}</span>
      </span>
    </Tooltip>
  );
}

/** The one mark at a task's end: its state while one holds, else its due date. */
export function TaskEndMark({ state, due }: { state?: TaskFacts["state"]; due?: string }) {
  if (state) return <StateMark kind={state.kind} label={state.label} />;
  if (!due) return null;
  return <span className="whitespace-nowrap text-meta tabular-nums text-cream-muted">{due}</span>;
}

function hasMenu(menu: TaskFacts["menu"]) {
  return menu !== undefined && menu !== null && menu !== false;
}

/**
 * One task in a list, as Linear's rows read: a 36px row of its priority, its key (muted, in
 * tabular numbers), its status, then its title, fading at its edge. After the title its facts sit
 * in a fixed order, each only when it has one: the subtasks done ("2/4"), its labels as
 * `TagDots`, its pull request (`PullRequestMark`) and the face of whoever has it. The row ends in
 * one mark in a column of its own, so marks line up down the list: a state while one holds (the
 * agent on it working), else the due date. With a `menu`, the ⋯ takes that mark's place on hover
 * and focus, and the same menu opens on a right-click. `selected` is the open task's neutral fill;
 * a done or canceled task's title goes muted. Its marks name themselves in tooltips; a press
 * anywhere on the row opens it.
 *
 * Rows sit under a `SectionHeading` per status, its `mark` the group's `TaskStatusMark`. A task on
 * a board is a `TaskCard`; a subtask in a task's details is a `ListRow` in a `RowGroup`.
 *
 * ```tsx
 * <TaskRow taskKey="HAR-22" title="Build the new homepage" status="in_progress" priority="high"
 *   subtasks={{ done: 2, total: 4 }} labels={[{ name: "Design", color: 3 }]}
 *   pullRequest={{ number: 142, state: "open" }} assignee={<Avatar size="xs">…</Avatar>}
 *   due="Dec 5" onOpen={open} menu={<MenuItem label="Copy link" onSelect={copy} />} />
 * ```
 */
export function TaskRow({
  taskKey,
  title,
  status,
  priority,
  subtasks,
  labels,
  pullRequest,
  assignee,
  due,
  state,
  onOpen,
  selected = false,
  menu,
  menuLabel,
  className,
  ...rest
}: TaskRowProps) {
  const withMenu = hasMenu(menu);
  const hasEnd = Boolean(state || due);
  const open = onOpen ? () => onOpen() : undefined;
  const hasMeta =
    Boolean(subtasks) || Boolean(labels?.length) || Boolean(pullRequest) || assignee != null;
  return (
    <div
      {...rest}
      data-slot="task-row"
      data-selected={selected || undefined}
      data-status={status}
      className={cn(
        "group/row relative",
        rowShape,
        "text-control text-cream transition-colors",
        "hover:bg-control-hover has-[[data-task-open]:focus-visible]:bg-control-hover",
        "data-[selected]:bg-control-active",
        className,
      )}
    >
      {onOpen ? (
        <button
          type="button"
          data-task-open
          aria-label={`${taskKey} ${title}`}
          aria-current={selected ? "true" : undefined}
          onClick={open}
          className="absolute inset-0 cursor-pointer rounded-md outline-none"
        />
      ) : null}
      <span className="pointer-events-none relative flex min-w-0 flex-1 items-center gap-2">
        <span className="pointer-events-auto flex" onClick={open}>
          <PriorityMark priority={priority} />
        </span>
        <span className="w-12 shrink-0 whitespace-nowrap text-meta tabular-nums text-cream-muted">
          {taskKey}
        </span>
        <span className="pointer-events-auto flex" onClick={open}>
          <TaskStatusMark status={status} />
        </span>
        <OverflowFadeText
          className={cn(
            "min-w-0 flex-1",
            taskIsClosed(status)
              ? "text-cream-muted"
              : selected
                ? "text-cream-bright"
                : "text-cream",
          )}
        >
          {title}
        </OverflowFadeText>
      </span>
      {hasMeta ? (
        <span
          data-slot="task-row-meta"
          className="relative flex shrink-0 items-center gap-3 pl-3 text-meta text-cream-muted"
          onClick={open}
        >
          {subtasks ? <TaskSubtaskCount subtasks={subtasks} /> : null}
          {labels?.length ? <TagDots tags={labels} /> : null}
          {pullRequest ? (
            <PullRequestMark
              number={pullRequest.number}
              state={pullRequest.state}
              label={pullRequest.label}
            />
          ) : null}
          {assignee != null ? <span className="flex shrink-0">{assignee}</span> : null}
        </span>
      ) : null}
      {hasEnd || withMenu ? (
        <span
          data-slot="task-row-end"
          className="relative grid h-6 w-12 shrink-0 justify-items-end [&>*]:col-start-1 [&>*]:row-start-1 items-center"
        >
          {hasEnd ? (
            <span
              className={cn(
                "flex items-center justify-end",
                withMenu && [
                  "group-hover/row:invisible group-focus-within/row:invisible",
                  "group-has-[[data-state=open]]/row:invisible group-has-[[data-context-open]]/row:invisible",
                ],
              )}
            >
              <TaskEndMark state={state} due={due} />
            </span>
          ) : null}
          {withMenu ? (
            <span className="flex items-center justify-end">
              <RowActions label={menuLabel ?? `Actions for ${taskKey}`}>{menu}</RowActions>
            </span>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
