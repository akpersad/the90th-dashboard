"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChannelStats, UploadRow, WorkflowHealth } from "@/types";
import { formatClock } from "@/lib/format";
import RefreshButton from "@/components/RefreshButton";
import WorkflowStatus from "@/components/WorkflowStatus";
import StatsRow from "@/components/StatsRow";
import UploadsTable, { PathFilter, KindFilter } from "@/components/UploadsTable";

const REFRESH_INTERVAL_MS = 60_000;

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json() as Promise<T>;
}

export default function DashboardPage() {
  const router = useRouter();
  const [channelStats, setChannelStats] = useState<ChannelStats | null>(null);
  const [uploads, setUploads] = useState<UploadRow[]>([]);
  const [workflowHealth, setWorkflowHealth] = useState<WorkflowHealth[]>([]);
  const [loading, setLoading] = useState(true); // first load only — drives skeletons
  const [refreshing, setRefreshing] = useState(false); // any subsequent fetch — drives spinner
  const [error, setError] = useState<string | null>(null);
  const [pathFilter, setPathFilter] = useState<PathFilter>("all");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [sortField, setSortField] = useState<keyof UploadRow>("uploadDate");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  // Guards against overlapping fetches (auto-refresh firing mid-request).
  const inFlight = useRef(false);

  // No synchronous setState here — all updates happen after the await — so this
  // is safe to call directly from an effect.
  const loadData = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;

    try {
      const [stats, uploadRows, health] = await Promise.all([
        fetchJson<ChannelStats>("/api/channel-stats"),
        fetchJson<UploadRow[]>("/api/uploads"),
        fetchJson<WorkflowHealth[]>("/api/workflow-status"),
      ]);
      setChannelStats(stats);
      setUploads(uploadRows);
      setWorkflowHealth(health);
      setError(null);
      setLastRefreshed(new Date());
    } catch (err) {
      console.error("dashboard fetch failed:", err);
      setError("Something went wrong fetching dashboard data.");
    } finally {
      inFlight.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Triggered by user / interval (never synchronously inside an effect body).
  const refresh = useCallback(() => {
    if (inFlight.current) return;
    setRefreshing(true);
    void loadData();
  }, [loadData]);

  // Initial fetch + 60s auto-refresh. loadData performs no synchronous setState
  // (every update is post-await), so the fetch-on-mount-then-poll pattern is safe
  // here despite the lint heuristic that can't see past the call.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadData();

    // Don't poll the YouTube/Sheets/n8n APIs while the tab/PWA is backgrounded —
    // it wastes quota and the data isn't being looked at. Instead, refresh once
    // the moment it becomes visible again so a reopened PWA shows fresh numbers.
    const id = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, REFRESH_INTERVAL_MS);

    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [loadData, refresh]);

  const handleLogout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Even if the request fails, the cookie is httpOnly and will expire;
      // sending the user to /login is the right move regardless.
    }
    router.replace("/login");
    router.refresh();
  }, [router]);

  const handleSort = useCallback((field: keyof UploadRow) => {
    setSortField((prevField) => {
      if (prevField === field) {
        setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        return prevField;
      }
      setSortDir("desc");
      return field;
    });
  }, []);

  // Full-screen error state (only when we have nothing to show yet).
  if (error && !channelStats) {
    return (
      <div className="flex min-h-[60vh] animate-enter flex-col items-center justify-center gap-4 px-6 text-center">
        <div
          aria-hidden="true"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-red-700 bg-red-950/40 text-2xl text-red-400"
        >
          !
        </div>
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold text-white">{error}</h2>
          <p className="text-sm text-gray-400">
            Check your connection — the dashboard will keep trying.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={refreshing}
          className="rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-600 disabled:opacity-60"
        >
          {refreshing ? "Trying…" : "Try Again"}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Header
        lastRefreshed={lastRefreshed}
        busy={loading || refreshing}
        onRefresh={refresh}
        onLogout={handleLogout}
      />

      {/* Stale-data banner: the last refresh failed but we still have data to show. */}
      {error && channelStats && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-700 bg-red-950/40 px-4 py-3 text-sm"
        >
          <span className="text-red-300">
            Couldn’t refresh — showing the last data we have.
          </span>
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            className="rounded-lg border border-red-700 px-3 py-1 font-medium text-red-200 transition-colors hover:border-red-500 hover:text-white disabled:opacity-60"
          >
            Retry
          </button>
        </div>
      )}

      {/* Polite status announcement for screen readers — not shown visually. */}
      <p className="sr-only" role="status" aria-live="polite">
        {refreshing
          ? "Refreshing dashboard data"
          : lastRefreshed
            ? `Dashboard updated at ${formatClock(lastRefreshed)}`
            : ""}
      </p>

      <div
        key={loading ? "loading" : "loaded"}
        className="flex animate-enter flex-col gap-6"
      >
        <WorkflowStatus workflows={workflowHealth} loading={loading} />
        <StatsRow stats={channelStats} loading={loading} />
        <UploadsTable
          uploads={uploads}
          pathFilter={pathFilter}
          onPathFilterChange={setPathFilter}
          kindFilter={kindFilter}
          onKindFilterChange={setKindFilter}
          sortField={sortField}
          sortDir={sortDir}
          onSort={handleSort}
        />
      </div>
    </div>
  );
}

function Header({
  lastRefreshed,
  busy,
  onRefresh,
  onLogout,
}: {
  lastRefreshed: Date | null;
  busy: boolean;
  onRefresh: () => void;
  onLogout: () => void;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-baseline gap-2">
        <h1 className="text-2xl font-bold tracking-wide text-white">
          THE <span className="text-red-500">90TH</span>
        </h1>
        <span className="text-gray-600">·</span>
        <span className="text-gray-400">@Watch90th</span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <RefreshButton onRefresh={onRefresh} loading={busy} />
        <button
          type="button"
          onClick={onLogout}
          className="rounded-lg border border-gray-700 px-3 py-1.5 text-sm text-gray-400 transition-colors hover:border-gray-500 hover:text-white"
        >
          Sign out
        </button>
        {lastRefreshed && (
          <span className="text-sm text-gray-400">
            Last updated: {formatClock(lastRefreshed)}
          </span>
        )}
      </div>
    </header>
  );
}
