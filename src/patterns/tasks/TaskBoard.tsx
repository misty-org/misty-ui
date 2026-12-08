import { CalendarDays, Check, Plus } from "lucide-react";
import * as React from "react";
import { cn } from "../../class_names";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import { TagDots } from "../../display/TagDot";
import { PriorityMark, TaskStatusMark, type TaskStatus } from "../../display/TaskMarks";
import { usePointerReorder } from "../../hooks/use_pointer_reorder";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { SectionHeading, type SectionHeadingAction } from "../../layout/SectionHeading";
import { RowActions } from "../../overlays/RowActions";
import {
  TaskChecklistCount,
  TaskDue,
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
    const columns = [...board.current.querySelectorAll<HTMLElement>("[data-task-column]")];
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
          "misty-scrollbar-rounded grid h-full min-h-0 min-w-0 grid-flow-col grid-rows-[minmax(0,1fr)] gap-4 overflow-x-scroll overflow-y-hidden",
          "auto-cols-[minmax(calc(var(--spacing)*60),calc(var(--spacing)*85.5))]",
          className,
        )}
      >
        {children}
      </div>
    </BoardContext.Provider>
  );
}

/**
 * One column of a `TaskBoard`, as Kaneo's: a faint well with rounded corners, filling the board's
 * height, headed by a `SectionHeading` with the column's `TaskStatusMark`, its name, how many tasks
 * it holds and a + that makes one there (`onAdd`); then its `TaskCard`s, 6.75px apart, scrolling on
 * their own; then its `footer` (a quiet Add task button). The whole well takes a dropped card, so
 * an empty column can be filled.
 * `id` is what `onMove` names as the column. `count` may be more than the cards drawn (a column of
 * done tasks shows its latest).
 */
export function TaskBoardColumn({
  id,
  status,
  title,
  count,
  onAdd,
  addLabel = "New task",
  action,
  footer,
  children,
}: {
  id: string;
  /** The status the column holds, drawn as its heading's mark. Leave it out for a column of
   * something else, such as an assignee. */
  status?: TaskStatus;
  title: string;
  count?: number;
  onAdd?: () => void;
  /** The + button's name. */
  addLabel?: string;
  /** The heading's one action in place of the +, such as Archive all completed on a done column. */
  action?: SectionHeadingAction;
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
  return (
    <Surface
      as="section"
      tone="faint"
      radius="xl"
      data-slot="task-board-column"
      data-task-column={id}
      aria-label={title}
      className="flex h-full min-h-0 min-w-0 flex-col"
    >
      <div className="shrink-0 pt-1 pr-2 pl-3">
        <SectionHeading
          title={title}
          count={count}
          as="h3"
          mark={status ? <TaskStatusMark status={status} bare /> : undefined}
          action={action ?? (onAdd ? { label: addLabel, icon: Plus, onSelect: onAdd } : undefined)}
        />
      </div>
      <div
        ref={listRef}
        {...listProps}
        role="list"
        className="flex min-h-12 flex-1 flex-col gap-1.5 overflow-y-auto px-1.5 pt-0.5 pb-1.5"
      >
        {children}
        {footer ? <div data-reorder-ignore className="flex px-1">{footer}</div> : null}
      </div>
    </Surface>
  );
}

export type TaskCardProps = TaskFacts & {
  /** The card's id, as `onMove` names it. */
  id: string;
  /** Its status: a done or canceled card goes quiet, its title muted. */
  status?: TaskStatus;
};

/**
 * One task on a `TaskBoard`, as Kaneo's cards: a card with a hairline edge on the card fill, its
 * key at the top left and, at the top right, a state while one holds and the face of whoever has
 * it; its title under that, medium and bright, three lines at most; and along its foot, starting at
 * its left, its facts as small framed chips in Kaneo's order: priority, due date, repeats, subtasks,
 * checklist, labels (two, then "+N") and fields (two). An overdue date turns the
 * failed tone. A done or canceled card goes quiet: its title muted and its foot left out. The edge
 * turns strong under the pointer and on the open card (`selected`). A press opens it; a drag moves
 * it (see `TaskBoard`). With a `menu`, the ⋯ takes the face's place on hover and focus, and the
 * same menu opens on a right-click.
 *
 * Only on a board: a task in a list is a `TaskRow`.
 */
export function TaskCard({
  id,
  taskKey,
  title,
  status,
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
  const dueMark = due ? (
    <span className={cn("inline-flex items-center gap-1", dueTone === "overdue" && "text-state-failed")}>
      <CalendarDays aria-hidden="true" />
      <TaskDue due={due} tone={dueTone === "overdue" ? "overdue" : undefined} label={dueLabel} />
    </span>
  ) : null;
  const shownLabels = labels?.slice(0, 2) ?? [];
  const labelMarks = shownLabels.length ? (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <TagDots tags={shownLabels} ring="card" />
      <OverflowFadeText className="min-w-0 max-w-36">{shownLabels.map((label) => label.name).join(", ")}</OverflowFadeText>
      {labels && labels.length > 2 ? <span className="shrink-0">{`+${labels.length - 2}`}</span> : null}
    </span>
  ) : null;
  const foot = quiet
    ? []
    : [
        priority !== "none" || controls?.priority ? (
          <CardChip key="priority" controlled={Boolean(controls?.priority)}>
            {controls?.priority ? controls.priority(priorityMark) : priorityMark}
          </CardChip>
        ) : null,
        dueMark ? (
          <CardChip key="due" controlled={Boolean(controls?.due)}>
            {controls?.due ? controls.due(dueMark) : dueMark}
          </CardChip>
        ) : null,
        repeats ? (
          <CardChip key="repeats">
            <TaskRepeats repeats={repeats} />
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
        labelMarks ? (
          <CardChip key="labels" controlled={Boolean(controls?.labels)} shrink>
            {controls?.labels ? controls.labels(labelMarks) : labelMarks}
          </CardChip>
        ) : null,
        fields?.length ? (
          <CardChip key="fields">
            <TaskFieldChips fields={fields} most={2} />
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
        "group/row relative flex min-w-0 flex-col rounded-lg bg-charcoal-card p-3",
        "[content-visibility:auto] [contain-intrinsic-block-size:auto_calc(var(--spacing)*20)]",
        "data-[checked]:bg-control-active",
        "hairline-outline outline-charcoal-border transition-colors",
        "hover:outline-charcoal-border-strong has-[[data-task-open]:focus-visible]:outline-charcoal-border-strong",
        "data-[selected]:outline-charcoal-border-strong",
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
        {face && controls?.assignee ? (
          <span className="pointer-events-auto flex shrink-0">{controls.assignee(face)}</span>
        ) : null}
        {(face && !controls?.assignee) || withMenu ? (
          <span className="grid shrink-0 place-items-center [&>*]:col-start-1 [&>*]:row-start-1">
            {face && !controls?.assignee ? (
              <span
                className={cn(
                  "flex",
                  withMenu && [
                    "group-hover/row:invisible group-focus-within/row:invisible",
                    "group-has-[[data-state=open]]/row:invisible group-has-[[data-context-open]]/row:invisible",
                  ],
                )}
              >
                {face}
              </span>
            ) : null}
            {withMenu ? (
              <span data-reorder-ignore className="pointer-events-auto flex">
                <RowActions label={menuLabel ?? `Actions for ${taskKey}`}>{menu}</RowActions>
              </span>
            ) : null}
          </span>
        ) : null}
      </span>
      <div className="pointer-events-none relative mt-1 min-w-0">
        <Text size="control" weight={quiet ? "regular" : "medium"} tone={quiet ? "muted" : "bright"} lines={3}>
          {title}
        </Text>
      </div>
      {foot.length ? (
        <span className="pointer-events-none relative mt-2.5 flex min-w-0 items-center gap-1 overflow-hidden text-caption text-cream-muted">
          {foot}
        </span>
      ) : null}
    </div>
  );
}

/**
 * One fact at a card's foot, framed as Kaneo's chips are: a hairline edge with the card's corners
 * for chips, holding its mark and words in the caption role. A chip that is a control (`controlled`,
 * a picker's `TaskChip`, a hover list) takes the pointer; the rest let a press through to the card.
 */
function CardChip({
  controlled = false,
  shrink = false,
  children,
}: {
  controlled?: boolean;
  shrink?: boolean;
  children: React.ReactNode;
}) {
  return (
    <span
      data-slot="task-card-chip"
      className={cn(
        "inline-flex h-6 items-center rounded-sm px-1 hairline-outline outline-charcoal-border",
        "[&_[data-slot=task-due]]:text-caption [&_[data-slot=task-subtasks]]:text-caption",
        shrink ? "min-w-0 shrink" : "shrink-0",
        controlled && "pointer-events-auto",
      )}
    >
      {children}
    </span>
  );
}
