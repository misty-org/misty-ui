import {
  PriorityMark,
  PullRequestMark,
  TaskStatusMark,
  Text,
  UnassignedFace,
  taskPriorities,
  taskPriorityName,
  taskStatuses,
  taskStatusName,
} from "../../../src";

export const meta = {
  name: "TaskStatusMark · PriorityMark · PullRequestMark · UnassignedFace",
  file: "display/TaskMarks.tsx",
  about: "A task's status, priority, linked pull request and empty assignee, each in the glyph box and named in its tooltip.",
  wide: false,
  order: 41,
};

const row = "flex min-w-0 items-center gap-2";

export default function Example() {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-2">
      {taskStatuses.map((status) => (
        <div key={status} className={row}>
          <TaskStatusMark status={status} />
          <Text size="meta" tone="muted">
            {taskStatusName(status)}
          </Text>
        </div>
      ))}
      {taskPriorities.map((priority) => (
        <div key={priority} className={row}>
          <PriorityMark priority={priority} />
          <Text size="meta" tone="muted">
            {taskPriorityName(priority)}
          </Text>
        </div>
      ))}
      <div className={row}>
        <PullRequestMark number={144} state="open" />
      </div>
      <div className={row}>
        <PullRequestMark number={137} state="merged" />
      </div>
      <div className={row}>
        <PullRequestMark number={129} state="closed" />
      </div>
      <div className={row}>
        <UnassignedFace />
        <Text size="meta" tone="muted">
          No one
        </Text>
      </div>
    </div>
  );
}
