export interface BuddyEngineChoice {
  id: string;
  name: string;
  installed: boolean;
}

export type BuddyMode = "background" | "drive" | "dry_run" | "guide";

export interface BuddyTurnTimings {
  vadPauseMs: number;
  transcribeMs: number;
  captureMs: number;
  startOfActionMs?: number | null;
  completedActionMs?: number | null;
  totalMs?: number | null;
}

export interface SixClocksMetrics {
  observationMs: number;
  transportMs: number;
  inferenceMs: number;
  dispatchMs: number;
  appResponseMs: number;
  feedbackMs: number;
  startOfActionMs?: number | null;
  completedActionMs?: number | null;
  totalMs?: number | null;
}
