/** Where a task stands, in the order a task moves through them. */
export type TaskStatus =
  | "triage"
  | "backlog"
  | "todo"
  | "in_progress"
  | "in_review"
  | "done"
  | "canceled";

/** Every status, in its order: the order of a status menu, a list's groups and a board's columns. */
export const taskStatuses: ReadonlyArray<TaskStatus> = [
  "triage",
  "backlog",
  "todo",
  "in_progress",
  "in_review",
  "done",
  "canceled",
];

const statusNames: Record<TaskStatus, string> = {
  triage: "Triage",
  backlog: "Backlog",
  todo: "Todo",
  in_progress: "In progress",
  in_review: "In review",
  done: "Done",
  canceled: "Canceled",
};

/** A status's own words, for its menu row, its group's heading and its mark's tooltip. */
export function taskStatusName(status: TaskStatus): string {
  return statusNames[status];
}

/** How much a task matters, from the most pressing; `none` is a task nobody has ranked. */
export type TaskPriority = "urgent" | "high" | "medium" | "low" | "none";

/** Every priority, in its order: the order of a priority menu. */
export const taskPriorities: ReadonlyArray<TaskPriority> = ["urgent", "high", "medium", "low", "none"];

const priorityNames: Record<TaskPriority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
  none: "No priority",
};

/** A priority's own words, for its menu row and its mark's tooltip. */
export function taskPriorityName(priority: TaskPriority): string {
  return priorityNames[priority];
}
