import React from "react";
import {
  PullRequestMark,
  TaskCard,
  TaskStatusMark,
} from "../../../src";

export const meta = {
  name: "TaskHoverList",
  file: "patterns/tasks/TaskHoverList.tsx",
  about: "Hover the subtasks or the pull request on the card to list them.",
  order: 44,
};

export default function Example() {
  const [opened, setOpened] = React.useState("");
  return (
    <div className="flex w-80 flex-col gap-2">
      <TaskCard
        id="HAR-31"
        taskKey="HAR-31"
        title="Redirect the old pricing links"
        priority="high"
        status="in_progress"
        subtasks={{
          done: 1,
          total: 3,
          items: [
            { id: "a", mark: <TaskStatusMark status="done" bare />, label: "HAR-32 List the old links", onSelect: () => setOpened("HAR-32") },
            { id: "b", mark: <TaskStatusMark status="in_progress" bare />, label: "HAR-33 Write the redirects", onSelect: () => setOpened("HAR-33") },
            { id: "c", mark: <TaskStatusMark status="todo" bare />, label: "HAR-34 Check them in staging", onSelect: () => setOpened("HAR-34") },
          ],
        }}
        pullRequest={{
          number: 142,
          state: "open",
          label: "2 pull requests",
          items: [
            { id: "142", mark: <PullRequestMark number={142} state="open" bare />, label: "Redirect pricing links" },
            { id: "139", mark: <PullRequestMark number={139} state="merged" bare />, label: "List old pricing links" },
          ],
        }}
      />
      {opened ? <span className="text-meta text-cream-muted">{`Opened ${opened}`}</span> : null}
    </div>
  );
}
