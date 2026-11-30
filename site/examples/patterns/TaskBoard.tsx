import { Link, Plus } from "lucide-react";
import React from "react";
import {
  AgentFace,
  Avatar,
  AvatarFallback,
  Button,
  MenuItem,
  TaskBoard,
  TaskBoardColumn,
  TaskCard,
  type FinderTagMark,
  type TaskCardProps,
  type TaskStatus,
} from "../../../src";

export const meta = {
  name: "TaskBoard · TaskBoardColumn · TaskCard",
  file: "patterns/tasks/TaskBoard.tsx",
  about: "Drag a card within a column or into another; ⌥⇧ and the arrows move a focused one.",
  wide: true,
  order: 43,
};

type Card = Omit<TaskCardProps, "id" | "onOpen" | "menu" | "assignee"> & {
  column: TaskStatus;
  who?: "sam" | "ana" | "scout";
};

const bug: FinderTagMark = { name: "Bug", color: 6 };
const design: FinderTagMark = { name: "Design", color: 3 };
const content: FinderTagMark = { name: "Content", color: 5 };

const start: Card[] = [
  { column: "todo", taskKey: "HAR-31", title: "Redirect the old pricing links", priority: "high", labels: [bug], due: "Dec 4", who: "sam" },
  { column: "todo", taskKey: "HAR-27", title: "Draft the launch email", priority: "medium", labels: [content], due: "Dec 8", who: "ana" },
  { column: "in_progress", taskKey: "HAR-35", title: "Safari: mobile menu stays open after navigation", priority: "urgent", labels: [bug], pullRequest: { number: 144, state: "open" }, state: { kind: "working" }, who: "scout" },
  { column: "in_progress", taskKey: "HAR-22", title: "Build the new homepage", priority: "high", labels: [design], subtasks: { done: 2, total: 4 }, due: "Dec 5", who: "sam" },
  { column: "in_review", taskKey: "HAR-24", title: "Pricing copy, final pass", priority: "high", labels: [content], pullRequest: { number: 139, state: "open" }, who: "ana" },
  { column: "done", taskKey: "HAR-21", title: "Move the docs to the new domain", priority: "medium", pullRequest: { number: 137, state: "merged" } },
];

const columns: { id: TaskStatus; title: string }[] = [
  { id: "todo", title: "Todo" },
  { id: "in_progress", title: "In progress" },
  { id: "in_review", title: "In review" },
  { id: "done", title: "Done" },
];

function face(who: Card["who"]) {
  if (who === "scout") return <AgentFace size="xs" tone="violet">Sc</AgentFace>;
  if (!who) return undefined;
  return (
    <Avatar size="xs" tone={who === "sam" ? "green" : "red"}>
      <AvatarFallback>{who === "sam" ? "S" : "AR"}</AvatarFallback>
    </Avatar>
  );
}

export default function Example() {
  const [cards, setCards] = React.useState(start);
  const [open, setOpen] = React.useState<string | null>(null);
  const move = (id: string, column: string, before: string | null) =>
    setCards((all) => {
      const card = all.find((one) => one.taskKey === id);
      if (!card) return all;
      const rest = all.filter((one) => one.taskKey !== id);
      const moved = { ...card, column: column as TaskStatus };
      const at = before ? rest.findIndex((one) => one.taskKey === before) : -1;
      if (at >= 0) return [...rest.slice(0, at), moved, ...rest.slice(at)];
      const last = rest.map((one) => one.column).lastIndexOf(column as TaskStatus);
      return last >= 0 ? [...rest.slice(0, last + 1), moved, ...rest.slice(last + 1)] : [...rest, moved];
    });
  return (
    <TaskBoard label="Website launch" onMove={move}>
      {columns.map((column) => {
        const inColumn = cards.filter((card) => card.column === column.id);
        return (
          <TaskBoardColumn
            key={column.id}
            id={column.id}
            status={column.id}
            title={column.title}
            count={inColumn.length}
            onAdd={() => undefined}
            footer={
              column.id === "todo" ? (
                <Button variant="quiet" icon={Plus}>
                  New task
                </Button>
              ) : undefined
            }
          >
            {inColumn.map(({ column: status, who, ...card }) => (
              <TaskCard
                key={card.taskKey}
                id={card.taskKey}
                {...card}
                status={status}
                assignee={face(who)}
                selected={open === card.taskKey}
                onOpen={() => setOpen(card.taskKey)}
                menu={<MenuItem icon={Link} label="Copy link" />}
              />
            ))}
          </TaskBoardColumn>
        );
      })}
    </TaskBoard>
  );
}
