import { Check, ListChecks, ListTree, Repeat } from "lucide-react";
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
import { FoldChevron } from "../../overlays/MenuChevron";
import { RowActions } from "../../overlays/RowActions";
import { Tooltip } from "../../overlays/Tooltip";
import { TaskHoverList, type TaskHoverItem } from "./TaskHoverList";

/** A task's subtasks: how many are done out of how many, and, to list them on hover, which. */
export type TaskSubtasks = { done: number; total: number; items?: ReadonlyArray<TaskHoverItem> };

/** The pull request linked to a task, and, to list them on hover, every one linked. */
export type TaskPullRequest = {
  number: number;
  state: PullRequestState;
  label?: string;
  items?: ReadonlyArray<TaskHoverItem>;
};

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
  /** When it is due, already written short ("Dec 5", "Tomorrow", "3d overdue"), in the muted text. */
  due?: string;
  /**
   * How near the due date is: `overdue` in the failed tone, `soon` (today or tomorrow) in the
   * waiting tone, `today` bright and medium, as Kaneo's lists show it.
   */
  dueTone?: "overdue" | "soon" | "today";
  /** The due date in full, for its tooltip: "Due Monday, October 13". */
  dueLabel?: string;
  /** How many of the checklist's items in its description are ticked, after a checklist glyph. */
  checklist?: TaskSubtasks;
  /** How it repeats, in words ("Every 2 weeks on Mon, Wed"): a repeat glyph named in its tooltip. */
  repeats?: string;
  /** Its own fields' values, `name` and `value` each, the first few as chips then "+N". */
  fields?: ReadonlyArray<{ name: string; value: string }>;
  /** Leave the key out, when the person has hidden keys. */
  hideKey?: boolean;
  /** Picked among several for one action: a check before it and the picked fill. */
  checked?: boolean;
  /**
   * Controls laid over its marks so they change in place without opening it, as Kaneo's chips do:
   * each is given the mark and returns it wrapped in a picker whose trigger is a `TaskChip`.
   */
  controls?: TaskControls;
  /**
   * A state that outranks the due date while it holds, such as the agent on it working
   * (`{ kind: "working" }`) or waiting on the person.
   */
  state?: { kind: StateMarkKind; label?: string };
  /** Opens the task; the press's event tells a ⌘- or ⇧-press (picking) from a plain one. */
  onOpen?: (event?: React.MouseEvent) => void;
  /** The open task: a neutral fill. */
  selected?: boolean;
  /** The task's actions as MenuItems, from the ⋯ on hover and from a right-click. */
  menu?: React.ReactNode | (() => React.ReactNode);
  /** The ⋯ button's name. Defaults to "Actions for {taskKey}". */
  menuLabel?: string;
};

export type TaskControls = {
  priority?(mark: React.ReactElement): React.ReactNode;
  assignee?(face: React.ReactNode): React.ReactNode;
  due?(text: React.ReactElement): React.ReactNode;
  labels?(dots: React.ReactElement): React.ReactNode;
};

/**
 * A task's mark made a control, as a `TaskRow`'s or `TaskCard`'s chips are: a bare button holding
 * the mark that takes the control wash under the pointer, for a picker's trigger. It keeps the
 * press from opening the task.
 */
export const TaskChip = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }
>(({ label, children, className, onClick, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    aria-label={label}
    data-task-chip
    data-reorder-ignore
    onClick={(event) => {
      event.stopPropagation();
      onClick?.(event);
    }}
    onPointerDown={(event) => event.stopPropagation()}
    className={cn(
      "pointer-events-auto inline-flex h-6 min-w-0 shrink-0 items-center gap-1 rounded-sm px-0.5 outline-none",
      "transition-colors hover:bg-control-hover focus-visible:bg-control-hover data-[state=open]:bg-control-active",
      className,
    )}
    {...props}
  >
    {children}
  </button>
));
TaskChip.displayName = "TaskChip";

/** Its due date in words, in the tone of how near it is, named in full in its tooltip. */
export function TaskDue({ due, tone, label }: { due: string; tone?: TaskFacts["dueTone"]; label?: string }) {
  const text = (
    <span
      data-slot="task-due"
      className={cn(
        "whitespace-nowrap text-meta tabular-nums",
        tone === "overdue"
          ? "font-medium text-state-failed"
          : tone === "soon"
            ? "text-state-waiting"
            : tone === "today"
              ? "font-medium text-cream-bright"
              : "text-cream-muted",
      )}
    >
      {due}
    </span>
  );
  return label ? <Tooltip content={label}>{text}</Tooltip> : text;
}

/** A count with its glyph, such as a checklist's "3/5", named in the tooltip. */
function TaskCount({ icon: Icon, done, total, name }: { icon: typeof ListTree; done: number; total: number; name: string }) {
  return (
    <Tooltip content={name}>
      <span
        role="img"
        aria-label={name}
        className={cn(
          "inline-flex shrink-0 items-center gap-1 text-meta tabular-nums",
          total && done === total ? "text-state-done" : "text-cream-muted",
        )}
      >
        <Icon aria-hidden="true" />
        <span>{`${done}/${total}`}</span>
      </span>
    </Tooltip>
  );
}

/** A task's checklist progress: the checklist glyph and "3/5", done in the done tone. */
export function TaskChecklistCount({ checklist }: { checklist: TaskSubtasks }) {
  return (
    <TaskCount icon={ListChecks} done={checklist.done} total={checklist.total} name={`${checklist.done} of ${checklist.total} checklist items done`} />
  );
}

/** That a task repeats: a repeat glyph, how it repeats named in its tooltip. */
export function TaskRepeats({ repeats }: { repeats: string }) {
  return (
    <Tooltip content={repeats}>
      <span role="img" aria-label={repeats} className="inline-flex shrink-0 text-cream-muted">
        <Repeat aria-hidden="true" />
      </span>
    </Tooltip>
  );
}

/** A task's own fields as quiet chips, "Name value", the first `most` then "+N" naming the rest. */
export function TaskFieldChips({
  fields,
  most,
}: {
  fields: ReadonlyArray<{ name: string; value: string }>;
  most: number;
}) {
  const shown = fields.slice(0, most);
  const rest = fields.slice(most);
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      {shown.map((field) => (
        <span
          key={field.name}
          className="inline-flex min-w-0 max-w-40 items-center gap-1 rounded-sm bg-row-hover px-1.5 text-caption text-cream-muted"
        >
          <OverflowFadeText>{field.value ? `${field.name} ${field.value}` : field.name}</OverflowFadeText>
        </span>
      ))}
      {rest.length ? (
        <Tooltip content={rest.map((field) => `${field.name}: ${field.value}`).join(", ")}>
          <span className="shrink-0 text-caption text-cream-muted">{`+${rest.length}`}</span>
        </Tooltip>
      ) : null}
    </span>
  );
}

export type TaskRowProps = TaskFacts & {
  status: TaskStatus;
  /**
   * How deep it sits under its parent in a list that folds subtasks under the task they belong
   * to: each step sets it in, as far as 6.
   */
  depth?: number;
  /** Its subtasks folded under it: the chevron before its priority that opens and closes them. */
  fold?: { open: boolean; onToggle(): void };
  /** Leave its status mark out, where the list's heading already names the status. */
  hideStatus?: boolean;
  /** Where it lives, such as its project's name: a muted column before the end mark. */
  place?: string;
  /** Layout only. */
  className?: string;
} & Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "children" | "className">;

/** Whether a task is over, so its view goes quiet. */
export function taskIsClosed(status: TaskStatus | undefined) {
  return status === "done" || status === "canceled";
}

/**
 * A task's subtasks as their glyph and "2/4", named in the tooltip, or, with `items`, listed
 * while it is hovered.
 */
export function TaskSubtaskCount({ subtasks, onPress }: { subtasks: TaskSubtasks; onPress?: () => void }) {
  const name = `${subtasks.done} of ${subtasks.total} subtasks done`;
  const mark = (
    <span
      role="img"
      aria-label={name}
      data-slot="task-subtasks"
      className="inline-flex shrink-0 items-center gap-1 text-meta tabular-nums text-cream-muted"
    >
      <ListTree aria-hidden="true" />
      <span>{`${subtasks.done}/${subtasks.total}`}</span>
    </span>
  );
  if (subtasks.items?.length)
    return (
      <TaskHoverList items={subtasks.items} label={name} onPress={onPress}>
        {mark}
      </TaskHoverList>
    );
  return <Tooltip content={name}>{mark}</Tooltip>;
}

/** A task's pull request as its mark, every linked one listed while it is hovered (`items`). */
export function TaskPullRequestMark({
  pullRequest,
  onPress,
}: {
  pullRequest: TaskPullRequest;
  onPress?: () => void;
}) {
  if (!pullRequest.items?.length)
    return <PullRequestMark number={pullRequest.number} state={pullRequest.state} label={pullRequest.label} />;
  return (
    <TaskHoverList
      items={pullRequest.items}
      label={pullRequest.label ?? `Pull request ${pullRequest.number}`}
      onPress={onPress}
    >
      <PullRequestMark number={pullRequest.number} state={pullRequest.state} bare />
    </TaskHoverList>
  );
}

/** The one mark at a task's end: its state while one holds, else its due date. */
export function TaskEndMark({
  state,
  due,
  dueTone,
  dueLabel,
}: {
  state?: TaskFacts["state"];
  due?: string;
  dueTone?: TaskFacts["dueTone"];
  dueLabel?: string;
}) {
  if (state) return <StateMark kind={state.kind} label={state.label} />;
  if (!due) return null;
  return <TaskDue due={due} tone={dueTone} label={dueLabel} />;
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
  dueTone,
  dueLabel,
  checklist,
  repeats,
  fields,
  hideKey = false,
  checked = false,
  controls,
  depth = 0,
  fold,
  hideStatus = false,
  place,
  state,
  onOpen,
  selected = false,
  menu,
  menuLabel,
  className,
  ...rest
}: TaskRowProps) {
  const withMenu = hasMenu(menu);
  const dueInMeta = Boolean(controls?.due && due && !state);
  const hasEnd = Boolean(state || (due && !dueInMeta));
  const open = onOpen ? (event: React.MouseEvent) => onOpen(event) : undefined;
  const hasMeta =
    Boolean(subtasks) ||
    Boolean(checklist) ||
    Boolean(repeats) ||
    Boolean(fields?.length) ||
    Boolean(labels?.length) ||
    Boolean(pullRequest) ||
    dueInMeta ||
    assignee != null;
  const priorityMark = <PriorityMark priority={priority} />;
  const dots = labels?.length ? <TagDots tags={labels} /> : null;
  const face = assignee != null ? <span className="flex shrink-0">{assignee}</span> : null;
  return (
    <div
      {...rest}
      data-slot="task-row"
      data-selected={selected || checked || undefined}
      data-checked={checked || undefined}
      data-status={status}
      style={depth ? { paddingInlineStart: `calc(var(--spacing) * ${2 + Math.min(depth, 6) * 4})` } : undefined}
      className={cn(
        "group/row relative",
        rowShape,
        "[content-visibility:auto] [contain-intrinsic-block-size:auto_calc(var(--spacing)*8)]",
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
        {checked ? (
          <span aria-label="Picked" role="img" className="flex shrink-0 text-cream-bright">
            <Check aria-hidden="true" />
          </span>
        ) : null}
        {fold ? (
          <button
            type="button"
            aria-label={fold.open ? `Hide subtasks of ${title}` : `Show subtasks of ${title}`}
            aria-expanded={fold.open}
            onClick={(event) => {
              event.stopPropagation();
              fold.onToggle();
            }}
            className="pointer-events-auto flex shrink-0 rounded-sm text-cream-muted outline-none hover:bg-control-hover focus-visible:bg-control-hover"
          >
            <FoldChevron open={fold.open} />
          </button>
        ) : null}
        <span className="pointer-events-auto flex" onClick={controls?.priority ? undefined : open}>
          {controls?.priority ? controls.priority(priorityMark) : priorityMark}
        </span>
        {hideKey ? null : (
          <span className="w-12 shrink-0 whitespace-nowrap text-meta tabular-nums text-cream-muted">
            {taskKey}
          </span>
        )}
        {hideStatus ? null : (
          <span className="pointer-events-auto flex" onClick={open}>
            <TaskStatusMark status={status} />
          </span>
        )}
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
          {repeats ? <TaskRepeats repeats={repeats} /> : null}
          {subtasks ? <TaskSubtaskCount subtasks={subtasks} onPress={onOpen ? () => onOpen() : undefined} /> : null}
          {checklist ? <TaskChecklistCount checklist={checklist} /> : null}
          {pullRequest ? (
            <TaskPullRequestMark pullRequest={pullRequest} onPress={onOpen ? () => onOpen() : undefined} />
          ) : null}
          {fields?.length ? <TaskFieldChips fields={fields} most={3} /> : null}
          {dots ? (controls?.labels ? controls.labels(dots) : dots) : null}
          {face ? (controls?.assignee ? controls.assignee(face) : face) : null}
          {dueInMeta && due && controls?.due
            ? controls.due(<TaskDue due={due} tone={dueTone} label={dueLabel} />)
            : null}
        </span>
      ) : null}
      {place ? (
        <span className="relative flex w-28 shrink-0 pl-3 text-meta text-cream-muted" onClick={open}>
          <OverflowFadeText className="min-w-0 flex-1">{place}</OverflowFadeText>
        </span>
      ) : null}
      {hasEnd || withMenu ? (
        <span
          data-slot="task-row-end"
          className="relative grid h-6 w-18 shrink-0 justify-items-end [&>*]:col-start-1 [&>*]:row-start-1 items-center"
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
              <TaskEndMark state={state} due={dueInMeta ? undefined : due} dueTone={dueTone} dueLabel={dueLabel} />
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
