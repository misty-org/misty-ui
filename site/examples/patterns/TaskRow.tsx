import { Copy, Link } from "lucide-react";
import React from "react";
import {
  AgentFace,
  Avatar,
  AvatarFallback,
  MenuItem,
  SectionHeading,
  TaskRow,
  TaskStatusMark,
  UnassignedFace,
} from "../../../src";

export const meta = {
  name: "TaskRow",
  file: "patterns/tasks/TaskRow.tsx",
  about: "Tasks grouped by status under a SectionHeading with its mark; hover a row for its ⋯.",
  wide: true,
  order: 42,
};

const menu = (
  <>
    <MenuItem icon={Link} label="Copy link" />
    <MenuItem icon={Copy} label="Copy key" />
  </>
);

export default function Example() {
  const [open, setOpen] = React.useState(true);
  const [selected, setSelected] = React.useState("HAR-35");
  return (
    <div className="grid max-w-3xl">
      <SectionHeading
        title="In progress"
        count={3}
        mark={<TaskStatusMark status="in_progress" bare />}
        open={open}
        onOpenChange={setOpen}
      />
      {open ? (
        <>
          <TaskRow
            taskKey="HAR-35"
            title="Safari: mobile menu stays open after navigation"
            status="in_progress"
            priority="urgent"
            labels={[{ name: "Bug", color: 6 }]}
            pullRequest={{ number: 144, state: "open" }}
            assignee={<AgentFace size="xs" tone="violet">Sc</AgentFace>}
            state={{ kind: "working", label: "Scout is working on it" }}
            selected={selected === "HAR-35"}
            onOpen={() => setSelected("HAR-35")}
            menu={menu}
          />
          <TaskRow
            taskKey="HAR-22"
            title="Build the new homepage"
            status="in_progress"
            priority="high"
            subtasks={{ done: 2, total: 4 }}
            labels={[
              { name: "Design", color: 3 },
              { name: "Engineering", color: 4 },
            ]}
            pullRequest={{ number: 142, state: "open" }}
            assignee={
              <Avatar size="xs" tone="green">
                <AvatarFallback>S</AvatarFallback>
              </Avatar>
            }
            due="Dec 5"
            selected={selected === "HAR-22"}
            onOpen={() => setSelected("HAR-22")}
            menu={menu}
          />
          <TaskRow
            taskKey="HAR-36"
            title="Open Graph pictures for every docs page"
            status="todo"
            priority="none"
            assignee={<UnassignedFace />}
            selected={selected === "HAR-36"}
            onOpen={() => setSelected("HAR-36")}
            menu={menu}
          />
          <TaskRow
            taskKey="HAR-21"
            title="Move the docs to the new domain"
            status="done"
            priority="medium"
            labels={[{ name: "Docs", color: 2 }]}
            pullRequest={{ number: 137, state: "merged" }}
            selected={selected === "HAR-21"}
            onOpen={() => setSelected("HAR-21")}
            menu={menu}
          />
        </>
      ) : null}
    </div>
  );
}
