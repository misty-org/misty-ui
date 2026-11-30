import { Plus } from "lucide-react";
import * as React from "react";
import { cn } from "../../class_names";
import { Text } from "../../display/Text";
import { TagDots } from "../../display/TagDot";
import { PriorityMark, PullRequestMark, TaskStatusMark, type TaskStatus } from "../../display/TaskMarks";
import { usePointerReorder } from "../../hooks/use_pointer_reorder";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { SectionHeading } from "../../layout/SectionHeading";
import { RowActions } from "../../overlays/RowActions";
import {
  TaskEndMark,
  TaskSubtaskCount,
  taskIsClosed,
  type TaskFacts,
} from "./TaskRow";

/**
 * A card moved on a board: the card, the column it now sits in, and the card it now sits before
 * in that column (null at the column's end).
 */
export type TaskBoardMove = (cardId: string, toColumn: string, beforeCardId: string | null) => void;

const BoardContext = React.createContext<{ scope: string; onMove?: TaskBoardMove } | null>(null);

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
 * Tasks as a board, as Kaneo's and Linear's: its `TaskBoardColumn`s side by side, each at least
 * 234px wide and sharing what room is left, scrolling sideways once they no longer fit. Cards move
 * by dragging with the pointer (never the native drag loop), within a column or into another, an
 * insertion line showing where they will land; Escape cancels. A focused card moves with ⌥⇧ and
 * the arrow keys: up and down in its column, left and right to the end of the column beside it.
 * Each move calls `onMove(cardId, toColumn, beforeCardId)`, and the caller moves the card (a drop
 * that leaves it where it was calls nothing). The board draws what it is given, so a card only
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
  className,
  children,
}: {
  /** What the board shows, for assistive technology, such as the project's name. */
  label: string;
  onMove?: TaskBoardMove;
  /** Layout only, such as its padding in the work. */
  className?: string;
  children: React.ReactNode;
}) {
  const scope = `task-board-${React.useId()}`;
  const board = React.useRef<HTMLDivElement>(null);
  const context = React.useMemo(() => ({ scope, onMove }), [scope, onMove]);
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
          "grid min-h-full min-w-0 grid-flow-col gap-3 overflow-x-auto",
          "auto-cols-[minmax(calc(var(--spacing)*52),1fr)]",
          className,
        )}
      >
        {children}
      </div>
    </BoardContext.Provider>
  );
}

/**
 * One column of a `TaskBoard`: a `SectionHeading` with the column's `TaskStatusMark`, its name,
 * how many tasks it holds and a + that makes one there (`onAdd`), then its `TaskCard`s, 6.75px
 * apart, then its `footer` (a quiet New task button, usually only under the first column). The
 * whole column, down to the board's foot, takes a dropped card, so an empty column can be filled.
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
  footer?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const board = React.useContext(BoardContext);
  const scope = board?.scope ?? "task-board";
  const list = React.useRef<HTMLDivElement | null>(null);
  const move = (cardId: string, beforeCardId: string | null) => {
    const root = list.current?.closest<HTMLElement>('[data-slot="task-board"]') ?? null;
    const now = placeOf(root, cardId);
    if (now && now.column === id && now.before === beforeCardId) return;
    board?.onMove?.(cardId, id, beforeCardId);
  };
  const reorder = usePointerReorder({
    scope,
    axis: "y",
    getDrag: (cardId, element) =>
      board?.onMove ? { id: cardId, label: element.dataset.taskLabel ?? cardId } : null,
    onDrop: (drag, targetId, after) => {
      if (!targetId) return move(drag.id, null);
      if (targetId === drag.id) return;
      const ids = cardsIn(list.current).filter((cardId) => cardId !== drag.id);
      move(drag.id, after ? (ids[ids.indexOf(targetId) + 1] ?? null) : targetId);
    },
    onKeyboardMove: (cardId, direction) => {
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
    <section
      data-slot="task-board-column"
      data-task-column={id}
      aria-label={title}
      className="flex min-w-0 flex-col"
    >
      <SectionHeading
        title={title}
        count={count}
        as="h3"
        mark={status ? <TaskStatusMark status={status} bare /> : undefined}
        action={onAdd ? { label: addLabel, icon: Plus, onSelect: onAdd } : undefined}
      />
      <div
        ref={listRef}
        {...listProps}
        role="list"
        className="flex min-h-12 flex-1 flex-col gap-1.5 pt-1"
      >
        {children}
        {footer ? <div data-reorder-ignore className="flex">{footer}</div> : null}
      </div>
    </section>
  );
}

export type TaskCardProps = TaskFacts & {
  /** The card's id, as `onMove` names it. */
  id: string;
  /** Its status: a done or canceled card goes quiet, its title muted. */
  status?: TaskStatus;
};

/**
 * One task on a `TaskBoard`, as a card with a hairline edge on the card fill: along its top its
 * priority, its key, then at the far end a state while one holds (the agent on it working) and the
 * face of whoever has it; its title under that, wrapping onto as many lines as it needs; and along
 * its foot, when it has them, its labels as `TagDots` with their names, then its subtasks, its pull
 * request and its due date. A done or canceled card goes quiet, its title muted. The edge turns
 * strong under the pointer and on the open card (`selected`). A press opens it; a drag moves it
 * (see `TaskBoard`). With a `menu`, the ⋯ takes the face's place on hover and focus, and the same
 * menu opens on a right-click.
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
  pullRequest,
  assignee,
  due,
  state,
  onOpen,
  selected = false,
  menu,
  menuLabel,
}: TaskCardProps) {
  const quiet = taskIsClosed(status);
  const withMenu = menu !== undefined && menu !== null && menu !== false;
  const hasFoot = Boolean(labels?.length || subtasks || pullRequest || due);
  return (
    <div
      role="listitem"
      data-slot="task-card"
      data-reorder-item={id}
      data-reorder-handle
      data-task-label={`${taskKey} ${title}`}
      data-selected={selected || undefined}
      data-status={status}
      className={cn(
        "group/row relative flex min-w-0 flex-col gap-1.5 rounded-xl bg-charcoal-card px-3 py-2.5",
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
          onClick={() => onOpen()}
          className="absolute inset-0 cursor-pointer rounded-xl outline-none"
        />
      ) : null}
      <span className="pointer-events-none relative flex h-5 min-w-0 items-center gap-2 text-meta text-cream-muted">
        <PriorityMark priority={priority} />
        <span className="min-w-0 flex-1 whitespace-nowrap tabular-nums">{taskKey}</span>
        {state ? <TaskEndMark state={state} /> : null}
        {assignee != null || withMenu ? (
          <span className="grid shrink-0 place-items-center [&>*]:col-start-1 [&>*]:row-start-1">
            {assignee != null ? (
              <span
                className={cn(
                  "flex",
                  withMenu && [
                    "group-hover/row:invisible group-focus-within/row:invisible",
                    "group-has-[[data-state=open]]/row:invisible group-has-[[data-context-open]]/row:invisible",
                  ],
                )}
              >
                {assignee}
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
      <div className="pointer-events-none relative min-w-0">
        <Text size="control" tone={quiet ? "muted" : "bright"} wrap>
          {title}
        </Text>
      </div>
      {hasFoot ? (
        <span className="pointer-events-none relative flex min-h-5 min-w-0 items-center gap-2 text-meta text-cream-muted">
          {labels?.length ? (
            <span className="flex min-w-0 items-center gap-1.5">
              <TagDots tags={labels} ring="card" />
              <OverflowFadeText className="min-w-0">
                {labels.map((label) => label.name).join(", ")}
              </OverflowFadeText>
            </span>
          ) : null}
          <span className="flex-1" />
          {subtasks ? <TaskSubtaskCount subtasks={subtasks} /> : null}
          {pullRequest ? (
            <PullRequestMark
              number={pullRequest.number}
              state={pullRequest.state}
              label={pullRequest.label}
            />
          ) : null}
          {due ? <TaskEndMark due={due} /> : null}
        </span>
      ) : null}
    </div>
  );
}
