import { Check, Plus } from "lucide-react";
import * as React from "react";
import { cn } from "../../classNames";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import { PriorityMark, TaskStatusMark, type TaskStatus } from "../../display/TaskMarks";
import { usePointerReorder } from "../../hooks/usePointerReorder";
import { SectionHeading, type SectionHeadingAction } from "../../layout/SectionHeading";
import { RowActions } from "../../overlays/RowActions";
import { Tooltip } from "../../overlays/Tooltip";
import { CardChip, DueFact, LabelsFact, PlaceFact } from "./TaskFactChips";
import {
  TaskChecklistCount,
  TaskEndMark,
  TaskFieldChips,
  TaskRepeats,
  TaskSubtaskCount,
  taskIsClosed,
  type TaskFacts,
} from "./TaskRow";

/**
 * A card moved on a board: the card, the column it now sits in, and the card it now sits before
 * in that column (null at the column's end).
 */
export type TaskBoardMove = (cardId: string, toColumn: string, beforeCardId: string | null) => void;

const BoardContext = React.createContext<{
  scope: string;
  onMove?: TaskBoardMove;
  sortedBy?: string;
} | null>(null);

const cardSelector = "[data-reorder-item]";

function cardsIn(list: HTMLElement | null) {
  return [...(list?.querySelectorAll<HTMLElement>(cardSelector) ?? [])]
    .filter((card) => card.closest("[data-reorder-list]") === list)
    .map((card) => card.dataset.reorderItem!);
}

function placeOf(board: HTMLElement | null, cardId: string) {
  const card = board?.querySelector<HTMLElement>(`[data-reorder-item="${CSS.escape(cardId)}"]`);
  const list = card?.closest<HTMLElement>("[data-reorder-list]") ?? null;
  const column = card?.closest<HTMLElement>("[data-task-column]")?.dataset.taskColumn;
  if (!card || !list || column === undefined) return null;
  const ids = cardsIn(list);
  return { column, before: ids[ids.indexOf(cardId) + 1] ?? null };
}

/** The width every column has, so the rows of a board cut into lanes line up. */
const columnsClass =
  "grid grid-flow-col gap-3 auto-cols-[minmax(calc(var(--spacing)*52),calc(var(--spacing)*85.5))]";

/**
 * Tasks as a board, as Kaneo's: its `TaskBoardColumn`s side by side, each a faint well from 270px
 * to 384px wide filling the board's height. The columns share the width the board has, but never
 * get narrower than 270px, so a narrow work column (a task open beside the board) scrolls the
 * board sideways rather than crushing the columns, with a scrollbar along its foot whose room is
 * always kept (its track is clear), so the columns never jump as it comes and goes; each column's
 * cards scroll on their own. Cards move
 * by dragging with the pointer (never the native drag loop), within a column or into another, an
 * insertion line showing where they will land; Escape cancels. A focused card moves with ⌥⇧ and
 * the arrow keys: up and down in its column, left and right to the end of the column beside it.
 * Each move calls `onMove(cardId, toColumn, beforeCardId)`, and the caller moves the card (a drop
 * that leaves it where it was calls nothing). Cards out of view are laid out only once they near
 * it, so a column of hundreds stays quick. The board draws what it is given, so a card only
 * moves once the caller's data says so.
 *
 * With `heads` the board is cut into lanes, a second grouping that runs across the columns: the
 * columns' headings (`TaskBoardColumnHead`) stay at the top while the whole board scrolls, and its
 * children are `TaskBoardLane`s, each with one `cell` column for every heading.
 *
 * Only for tasks; a list of them is `TaskRow`s under their status headings.
 *
 * ```tsx
 * <TaskBoard label="Website launch" onMove={(id, column, before) => move(id, column, before)}>
 *   <TaskBoardColumn id="todo" status="todo" title="Todo" count={3} onAdd={create}>
 *     <TaskCard id="HAR-31" taskKey="HAR-31" title="Redirect the old pricing links" priority="high" />
 *   </TaskBoardColumn>
 * </TaskBoard>
 * ```
 */
export function TaskBoard({
  label,
  onMove,
  sortedBy,
  heads,
  className,
  children,
}: {
  /** What the board shows, for assistive technology, such as the project's name. */
  label: string;
  onMove?: TaskBoardMove;
  /**
   * What the columns are sorted by when it isn't by hand ("priority"): a dragged card then lights
   * the whole column with "Sorted by priority" instead of an insertion line, lands at its end,
   * and ⌥⇧↑ and ↓ leave it where it is.
   */
  sortedBy?: string;
  /** The columns' headings, which cut the board into the `TaskBoardLane`s given as its children. */
  heads?: React.ReactNode;
  /** Layout only, such as its padding in the work. */
  className?: string;
  children: React.ReactNode;
}) {
  const scope = `task-board-${React.useId()}`;
  const board = React.useRef<HTMLDivElement>(null);
  const context = React.useMemo(() => ({ scope, onMove, sortedBy }), [scope, onMove, sortedBy]);
  const sideways = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!onMove || !event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return;
    const direction = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (!direction) return;
    const card = (event.target as Element).closest<HTMLElement>(cardSelector);
    const from = card?.closest<HTMLElement>("[data-task-column]");
    if (!card || !from || !board.current?.contains(from)) return;
    const row = from.closest<HTMLElement>("[data-task-lane]") ?? board.current;
    const columns = [...row.querySelectorAll<HTMLElement>("[data-task-column]")];
    const to = columns[columns.indexOf(from) + direction];
    if (!to?.dataset.taskColumn) return;
    event.preventDefault();
    onMove(card.dataset.reorderItem!, to.dataset.taskColumn, null);
  };
  return (
    <BoardContext.Provider value={context}>
      <div
        ref={board}
        role="group"
        aria-label={label}
        data-slot="task-board"
        onKeyDown={sideways}
        className={cn(
          "misty-scrollbar-rounded h-full min-h-0 min-w-0",
          heads
            ? "overflow-auto"
            : cn(columnsClass, "grid-rows-[minmax(0,1fr)] overflow-x-scroll overflow-y-hidden"),
          className,
        )}
      >
        {heads ? (
          <div className="flex w-full min-w-min flex-col gap-2">
            <div className={cn(columnsClass, "sticky top-0 z-(--stack-float) bg-charcoal-bg")}>
              {heads}
            </div>
            {children}
          </div>
        ) : (
          children
        )}
      </div>
    </BoardContext.Provider>
  );
}

/** What a column's heading says and offers. */
type ColumnHead = {
  /** The status the column holds, drawn as its heading's mark. Leave it out for a column of
   * something else, such as an assignee. */
  status?: TaskStatus;
  /** What the column holds when that isn't a status: a face, a priority or a label's dot. */
  mark?: React.ReactNode;
  title: string;
  count?: number;
  onAdd?: () => void;
  /** The + button's name. */
  addLabel?: string;
  /** The heading's one action in place of the +, such as Archive all completed on a done column. */
  action?: SectionHeadingAction;
};

/** The heading of one column on a `TaskBoard` cut into lanes, given in its `heads`. */
export function TaskBoardColumnHead({
  status,
  mark,
  title,
  count,
  onAdd,
  addLabel = "New task",
  action,
}: ColumnHead) {
  return (
    <SectionHeading
      title={title}
      count={count}
      as="h3"
      mark={status ? <TaskStatusMark status={status} bare /> : mark}
      action={action ?? (onAdd ? { label: addLabel, icon: Plus, onSelect: onAdd } : undefined)}
    />
  );
}

/**
 * One lane of a `TaskBoard` with `heads`: its heading, which folds it and stays in view as the
 * board scrolls sideways, over one `TaskBoardColumn` with `cell` for every column.
 */
export function TaskBoardLane({
  title,
  mark,
  count,
  open,
  onOpenChange,
  children,
}: {
  title: string;
  mark?: React.ReactNode;
  count?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <section data-task-lane aria-label={title} className="flex min-w-0 flex-col gap-1">
      <div className="sticky left-0 w-fit max-w-full">
        <SectionHeading
          title={title}
          mark={mark}
          count={count}
          as="h3"
          open={open}
          onOpenChange={onOpenChange}
        />
      </div>
      {open ? <div className={columnsClass}>{children}</div> : null}
    </section>
  );
}

/**
 * One column of a `TaskBoard`, as Kaneo's: a faint well with rounded corners, filling the board's
 * height, headed by a `SectionHeading` with the column's `TaskStatusMark`, its name, how many tasks
 * it holds and a + that makes one there (`onAdd`); then its `TaskCard`s, 6.75px apart, scrolling on
 * their own; then its `footer` (a quiet Add task button). The whole well takes a dropped card, so
 * an empty column can be filled.
 * `id` is what `onMove` names as the column. `count` may be more than the cards drawn (a column of
 * done tasks shows its latest). `folded` is only its heading in a framed row, as Linear lists the
 * columns with nothing in them, so the ones that hold work have the room; it takes a card all the
 * same. `cell` is where the column crosses a `TaskBoardLane`: the well without its heading, as tall
 * as the cards in the lane.
 */
export function TaskBoardColumn({
  id,
  status,
  mark,
  title,
  count,
  onAdd,
  addLabel,
  action,
  folded = false,
  cell = false,
  footer,
  children,
}: ColumnHead & {
  id: string;
  folded?: boolean;
  cell?: boolean;
  footer?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const board = React.useContext(BoardContext);
  const scope = board?.scope ?? "task-board";
  const list = React.useRef<HTMLDivElement | null>(null);
  const move = (cardId: string, beforeCardId: string | null) => {
    const root = list.current?.closest<HTMLElement>('[data-slot="task-board"]') ?? null;
    const now = placeOf(root, cardId);
    if (now && now.column === id && (now.before === beforeCardId || board?.sortedBy)) return;
    board?.onMove?.(cardId, id, beforeCardId);
  };
  const reorder = usePointerReorder({
    scope,
    axis: "y",
    pastEnd: "start",
    getDrag: (cardId, element) =>
      board?.onMove ? { id: cardId, label: element.dataset.taskLabel ?? cardId } : null,
    onDrop: (drag, targetId, after) => {
      if (!targetId) return move(drag.id, null);
      if (targetId === drag.id) return;
      const ids = cardsIn(list.current).filter((cardId) => cardId !== drag.id);
      move(drag.id, after ? (ids[ids.indexOf(targetId) + 1] ?? null) : targetId);
    },
    whole: board?.sortedBy ? `Sorted by ${board.sortedBy}` : undefined,
    onKeyboardMove: (cardId, direction) => {
      if (board?.sortedBy) return;
      const ids = cardsIn(list.current);
      const at = ids.indexOf(cardId);
      if (direction < 0 && at > 0) move(cardId, ids[at - 1]);
      if (direction > 0 && at < ids.length - 1) move(cardId, ids[at + 2] ?? null);
    },
  });
  const { ref: setList, ...listProps } = reorder;
  const listRef = React.useCallback(
    (element: HTMLDivElement | null) => {
      list.current = element;
      setList(element);
    },
    [setList],
  );
  const heading = (
    <TaskBoardColumnHead {...{ status, mark, title, count, onAdd, addLabel, action }} />
  );
  if (folded)
    return (
      <div ref={listRef} {...listProps} data-task-column={id} role="group" aria-label={title}>
        <Surface edge="hairline" radius="lg">
          {heading}
        </Surface>
      </div>
    );
  return (
    <Surface
      as="section"
      tone="faint"
      radius="xl"
      data-slot="task-board-column"
      data-task-column={id}
      aria-label={title}
      className={cn("flex min-w-0 flex-col", !cell && "h-full min-h-0")}
    >
      {cell ? null : <div className="shrink-0 px-2 pt-1">{heading}</div>}
      <div
        ref={listRef}
        {...listProps}
        role="list"
        className={cn(
          "flex min-h-12 flex-1 flex-col gap-1.5 px-2 pb-2",
          cell ? "pt-2" : "overflow-y-auto pt-1",
        )}
      >
        {children}
        {footer ? <div data-reorder-ignore className="flex">{footer}</div> : null}
      </div>
    </Surface>
  );
}

export type TaskCardProps = TaskFacts & {
  /** The card's id, as `onMove` names it. */
  id: string;
  /** Its status: a done or canceled card goes quiet, its title muted. */
  status?: TaskStatus;
  /** Draws its status mark before its title. */
  showStatus?: boolean;
};

/**
 * One task on a `TaskBoard`: a card with a hairline edge on the card fill, laid out as Linear's: its
 * key at the top left and, at the top right, a state while one holds and the face of whoever has
 * it; its title under that, medium and bright, three lines at most, after its status with
 * `showStatus`; then its facts as small framed chips: priority, due date, project, labels (two, then
 * "+N"), fields (two), subtasks, checklist and repeats; and last, quiet, the day it was made. An
 * overdue date turns the failed tone. A done or canceled card goes quiet: its title muted and its
 * chips left out. The edge turns strong under the pointer and on the open card (`selected`). A press
 * opens it; a drag moves it (see `TaskBoard`). With a `menu`, the ⋯ stands before the face on hover
 * and focus, and the same menu opens on a right-click.
 *
 * Only on a board: a task in a list is a `TaskRow`.
 */
export function TaskCard({
  id,
  taskKey,
  title,
  status,
  showStatus = false,
  places,
  priority,
  subtasks,
  labels,
  assignee,
  due,
  dueTone,
  dueLabel,
  checklist,
  repeats,
  fields,
  moments,
  hideKey = false,
  checked = false,
  controls,
  state,
  onOpen,
  selected = false,
  menu,
  menuLabel,
}: TaskCardProps) {
  const quiet = taskIsClosed(status);
  const withMenu = menu !== undefined && menu !== null && menu !== false;
  const press = onOpen ? () => onOpen() : undefined;
  const face = assignee != null ? <span className="flex">{assignee}</span> : null;
  const priorityMark = <PriorityMark priority={priority} />;
  const foot = quiet
    ? []
    : [
        priority !== "none" || controls?.priority ? (
          <CardChip key="priority" controlled={Boolean(controls?.priority)}>
            {controls?.priority ? controls.priority(priorityMark) : priorityMark}
          </CardChip>
        ) : null,
        due ? (
          <DueFact key="due" due={due} tone={dueTone} label={dueLabel} control={controls?.due} />
        ) : null,
        ...(places ?? []).map(({ name, mark }) => <PlaceFact key={`place:${name}`} place={name} mark={mark} />),
        labels?.length ? (
          <LabelsFact key="labels" labels={labels} control={controls?.labels} />
        ) : null,
        fields?.length ? (
          <CardChip key="fields">
            <TaskFieldChips fields={fields} most={2} />
          </CardChip>
        ) : null,
        subtasks ? (
          <CardChip key="subtasks" controlled>
            <TaskSubtaskCount subtasks={subtasks} onPress={press} />
          </CardChip>
        ) : null,
        checklist ? (
          <CardChip key="checklist">
            <TaskChecklistCount checklist={checklist} />
          </CardChip>
        ) : null,
        repeats ? (
          <CardChip key="repeats">
            <TaskRepeats repeats={repeats} />
          </CardChip>
        ) : null,
      ].filter(Boolean);
  return (
    <div
      role="listitem"
      data-slot="task-card"
      data-reorder-item={id}
      data-reorder-handle
      data-task-label={`${taskKey} ${title}`}
      data-selected={selected || checked || undefined}
      data-checked={checked || undefined}
      data-status={status}
      className={cn(
        "group/row relative flex min-w-0 flex-col rounded-lg bg-charcoal-card p-3 transition-colors",
        "[content-visibility:auto] [contain-intrinsic-block-size:auto_calc(var(--spacing)*20)]",
        "hover:bg-row-hover has-[[data-task-open]:focus-visible]:bg-row-hover",
        "data-[selected]:bg-control-hover data-[checked]:bg-control-active",
      )}
    >
      {onOpen ? (
        <button
          type="button"
          data-task-open
          aria-label={`${taskKey} ${title}`}
          aria-current={selected ? "true" : undefined}
          onClick={(event) => onOpen(event)}
          className="absolute inset-0 cursor-pointer rounded-lg outline-none"
        />
      ) : null}
      <span className="pointer-events-none relative flex h-5 min-w-0 items-center gap-2">
        {checked ? (
          <span role="img" aria-label="Picked" className="flex text-cream-bright">
            <Check aria-hidden="true" />
          </span>
        ) : null}
        <Text size="caption" tone="muted" className="min-w-0 flex-1 tabular-nums">
          {hideKey ? "" : taskKey}
        </Text>
        {state ? <TaskEndMark state={state} /> : null}
        {withMenu ? (
          <span data-reorder-ignore className="pointer-events-auto flex">
            <RowActions label={menuLabel ?? `Actions for ${taskKey}`}>{menu}</RowActions>
          </span>
        ) : null}
        {face ? (
          <span className={cn("flex shrink-0", controls?.assignee && "pointer-events-auto")}>
            {controls?.assignee ? controls.assignee(face) : face}
          </span>
        ) : null}
      </span>
      <div className="pointer-events-none relative mt-1 flex min-w-0 items-start gap-1.5">
        {showStatus && status ? (
          <span
            className={cn(
              "-ml-1 flex h-[1lh] shrink-0 items-center text-control",
              controls?.status && "pointer-events-auto",
            )}
          >
            {controls?.status ? (
              controls.status(<TaskStatusMark status={status} />)
            ) : (
              <TaskStatusMark status={status} />
            )}
          </span>
        ) : null}
        <Text
          size="control"
          weight={quiet ? "regular" : "medium"}
          tone={quiet ? "muted" : "bright"}
          lines={3}
          className="min-w-0 flex-1"
        >
          {title}
        </Text>
      </div>
      {foot.length ? (
        <span className="pointer-events-none relative mt-2.5 flex min-w-0 flex-wrap items-center gap-1 text-caption text-cream-muted">
          {foot}
        </span>
      ) : null}
      {moments?.length ? (
        <span className="pointer-events-none relative mt-2 flex min-w-0 flex-wrap gap-x-3 text-caption text-cream-muted">
          {moments.map((moment) => (
            <Tooltip key={moment.name} content={moment.label}>
              <span>{`${moment.name} ${moment.value}`}</span>
            </Tooltip>
          ))}
        </span>
      ) : null}
    </div>
  );
}
