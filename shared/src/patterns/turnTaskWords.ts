/** Where one task of a turn's list is. */
export type TurnTaskState =
  "pending" | "working" | "waiting" | "done" | "failed" | "skipped";

export const taskWords: Record<TurnTaskState, string> = {
  pending: "Not started",
  working: "In progress",
  waiting: "Waiting",
  done: "Done",
  failed: "Failed",
  skipped: "Skipped",
};
