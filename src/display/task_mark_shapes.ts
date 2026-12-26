import type { TaskPriority } from "./task_words";

/** The drawings inside a task's marks, in their 18px box. */
export const taskMarkPaths = {
  triage: "M6 9h6M7.6 7.3 5.9 9l1.7 1.7M10.4 7.3 12.1 9l-1.7 1.7",
  inProgress: "M9 5.8 A3.2 3.2 0 0 1 9 12.2 Z",
  inReview: "M9 9 L9 5.8 A3.2 3.2 0 1 1 5.8 9 Z",
  done: "m6.2 9.1 2 2 3.7-4",
  canceled: "m6.7 6.7 4.6 4.6M11.3 6.7l-4.6 4.6",
  urgent: "M9 6.2v3.3",
  none: "M3.6 9h1.9M8.05 9h1.9M12.5 9h1.9",
} as const;

export const priorityBars = [
  { x: 3.8, y: 10.4, height: 4.1 },
  { x: 7.9, y: 7.4, height: 7.1 },
  { x: 12, y: 4.4, height: 10.1 },
] as const;

/** How many of a priority's bars are filled. */
export const priorityBarsFilled: Record<Exclude<TaskPriority, "urgent" | "none">, number> = {
  high: 3,
  medium: 2,
  low: 1,
};
