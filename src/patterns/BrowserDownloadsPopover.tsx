export type BrowserDownloadStatus =
  | "inProgress"
  | "paused"
  | "completed"
  | "cancelled"
  | "interrupted";

export interface BrowserDownloadItem {
  id: string;
  suggestedName: string;
  destinationPath: string;
  receivedBytes: number;
  totalBytes?: number | null;
  percentComplete: number;
  state: BrowserDownloadStatus;
  agentId?: string | null;
}
