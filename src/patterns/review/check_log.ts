// The jobs behind a check and what one of them printed.
export type CheckJob = {
  id: number;
  name: string;
  state: string;
  failedSteps: string[];
};
export type CheckViewer = { id: number; login: string };
export type CheckLogDetails = {
  jobs: CheckJob[];
  selected: number | null;
  viewer: CheckViewer | null;
  excerpt: { text: string; truncated: boolean } | null;
  logUnavailable: boolean;
  hasMore: boolean;
};

const failedStates = [
  "failure",
  "failed",
  "timed_out",
  "cancelled",
  "canceled",
];
/** Whether a job can be asked to run again. */
export const checkJobFailed = (job: Pick<CheckJob, "state">) =>
  failedStates.includes(job.state);
