"use client";

import { useMemo } from "react";
import { UploadRow } from "@/types";
import { formatDate, formatDuration, formatNumber } from "@/lib/format";

interface UploadsTableProps {
  uploads: UploadRow[];
  pathFilter: "all" | 1 | 2;
  onPathFilterChange: (filter: "all" | 1 | 2) => void;
  sortField: keyof UploadRow;
  sortDir: "asc" | "desc";
  onSort: (field: keyof UploadRow) => void;
}

const SORTABLE: ReadonlySet<keyof UploadRow> = new Set([
  "uploadDate",
  "duration",
  "views24h",
  "views48h",
]);

/** Compare two rows by an arbitrary field; nulls always sort last. */
function compareRows(a: UploadRow, b: UploadRow, field: keyof UploadRow): number {
  const av = a[field];
  const bv = b[field];

  if (av === null && bv === null) return 0;
  if (av === null) return 1; // nulls last
  if (bv === null) return -1;

  if (field === "uploadDate") {
    return new Date(av as string).getTime() - new Date(bv as string).getTime();
  }
  if (typeof av === "number" && typeof bv === "number") {
    return av - bv;
  }
  return String(av).localeCompare(String(bv));
}

const PATH_PILL: Record<number, string> = {
  1: "bg-blue-900 text-blue-300",
  2: "bg-purple-900 text-purple-300",
};

export default function UploadsTable({
  uploads,
  pathFilter,
  onPathFilterChange,
  sortField,
  sortDir,
  onSort,
}: UploadsTableProps) {
  const rows = useMemo(() => {
    const filtered =
      pathFilter === "all"
        ? uploads
        : uploads.filter((u) => u.path === pathFilter);

    const sorted = [...filtered].sort((a, b) => {
      const cmp = compareRows(a, b, sortField);
      return sortDir === "asc" ? cmp : -cmp;
    });

    return sorted;
  }, [uploads, pathFilter, sortField, sortDir]);

  return (
    <section aria-label="Upload log">
      {/* Filter bar */}
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex gap-2" role="group" aria-label="Filter by path">
          <FilterPill active={pathFilter === "all"} onClick={() => onPathFilterChange("all")}>
            All Paths
          </FilterPill>
          <FilterPill active={pathFilter === 1} onClick={() => onPathFilterChange(1)}>
            Path 1
          </FilterPill>
          <FilterPill active={pathFilter === 2} onClick={() => onPathFilterChange(2)}>
            Path 2
          </FilterPill>
        </div>
        <span className="shrink-0 text-sm text-gray-500">
          {rows.length} video{rows.length === 1 ? "" : "s"}
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-800 bg-gray-900">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr className="bg-gray-800 text-xs uppercase tracking-widest text-gray-400">
              <SortHeader field="uploadDate" {...{ sortField, sortDir, onSort }}>
                Date
              </SortHeader>
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Path</th>
              <th className="px-4 py-3 font-medium">Teams</th>
              <th className="px-4 py-3 font-medium">Venue</th>
              <SortHeader field="duration" {...{ sortField, sortDir, onSort }}>
                Duration
              </SortHeader>
              <SortHeader field="views24h" {...{ sortField, sortDir, onSort }}>
                Views 24h
              </SortHeader>
              <SortHeader field="views48h" {...{ sortField, sortDir, onSort }}>
                Views 48h
              </SortHeader>
              <th className="px-4 py-3 font-medium">Link</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-sm text-gray-500">
                  No uploads to show.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.videoId}
                  className="border-t border-gray-800 text-sm text-white transition-colors hover:bg-gray-800/50"
                >
                  <td className="whitespace-nowrap px-4 py-3 text-gray-300">
                    {formatDate(row.uploadDate)}
                  </td>
                  <td className="px-4 py-3">
                    <span title={row.title}>{truncate(row.title, 35)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${
                        PATH_PILL[row.path] ?? "bg-gray-800 text-gray-300"
                      }`}
                    >
                      Path {row.path}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-300">
                    {row.homeTeam} vs {row.awayTeam}
                  </td>
                  <td className="px-4 py-3 text-gray-300">{row.venue}</td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-gray-300">
                    {formatDuration(row.duration)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-gray-300">
                    {row.views24h === null ? "—" : formatNumber(row.views24h)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-gray-300">
                    {row.views48h === null ? "—" : formatNumber(row.views48h)}
                  </td>
                  <td className="px-4 py-3">
                    <a
                      href={`https://youtube.com/watch?v=${row.videoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Watch "${row.title}" on YouTube`}
                      className="text-red-500 transition-colors hover:text-red-400"
                    >
                      ▶
                    </a>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-3 py-1 text-sm transition-colors ${
        active
          ? "bg-red-500 text-white"
          : "bg-gray-800 text-gray-400 hover:bg-gray-700"
      }`}
    >
      {children}
    </button>
  );
}

function SortHeader({
  field,
  sortField,
  sortDir,
  onSort,
  children,
}: {
  field: keyof UploadRow;
  sortField: keyof UploadRow;
  sortDir: "asc" | "desc";
  onSort: (field: keyof UploadRow) => void;
  children: React.ReactNode;
}) {
  const isActive = sortField === field;
  const isSortable = SORTABLE.has(field);

  return (
    <th className="px-4 py-3 font-medium">
      {isSortable ? (
        <button
          type="button"
          onClick={() => onSort(field)}
          className="inline-flex items-center gap-1 uppercase tracking-widest transition-colors hover:text-white"
          aria-label={`Sort by ${children}`}
        >
          {children}
          {isActive && <span aria-hidden="true">{sortDir === "asc" ? "↑" : "↓"}</span>}
        </button>
      ) : (
        children
      )}
    </th>
  );
}
