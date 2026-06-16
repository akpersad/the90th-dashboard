/** Shared formatting utilities used across the dashboard. */

/** Format a large number with US thousands separators, e.g. 4320 -> "4,320". */
export function formatNumber(value: number): string {
  return value.toLocaleString("en-US");
}

/** Format a duration in seconds as minutes:seconds, e.g. 54 -> "0:54", 84.4 -> "1:24". */
export function formatDuration(seconds: number): string {
  const totalSeconds = Math.round(seconds);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Format an ISO datetime as "Jun 16, 11:08 AM". */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/** Format a Date as a short clock time, e.g. "2:14 PM". */
export function formatClock(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/** Format an ISO datetime as human-readable relative time, e.g. "3 minutes ago". */
export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
