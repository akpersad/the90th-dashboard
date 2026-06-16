export interface ChannelStats {
  subscriberCount: number;
  totalViewCount: number;
  videoCount: number;
  avgViewsPerShort: number; // totalViewCount / videoCount, rounded to nearest integer
}

export interface UploadRow {
  uploadDate: string; // ISO datetime string, e.g. "2026-06-16T11:08:33.760-04:00"
  videoId: string;
  title: string;
  path: number; // 1 or 2
  homeTeam: string;
  awayTeam: string;
  venue: string;
  duration: number; // seconds, may be decimal
  uploadKey: string;
  views24h: number | null; // null if cell is empty
  views48h: number | null; // null if cell is empty
}

export type WorkflowExecutionStatus = "success" | "error" | "running" | "unknown";

export interface WorkflowHealth {
  workflowName: string;
  status: WorkflowExecutionStatus;
  lastRunAt: string | null; // ISO datetime string of most recent execution start
  errorMessage: string | null; // present only when status is 'error'
}

/** Standard error shape returned by every API route on failure. */
export interface ApiError {
  error: string;
}
