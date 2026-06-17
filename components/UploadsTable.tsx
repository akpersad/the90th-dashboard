"use client";

import { useMemo } from "react";
import { UploadRow, VideoKind } from "@/types";
import { formatDate, formatDuration, formatNumber } from "@/lib/format";

export type PathFilter = "all" | number;
export type KindFilter = "all" | VideoKind;

interface UploadsTableProps {
  uploads: UploadRow[];
  pathFilter: PathFilter;
  onPathFilterChange: (filter: PathFilter) => void;
  kindFilter: KindFilter;
  onKindFilterChange: (filter: KindFilter) => void;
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

// Labels for the mobile sort control (table headers aren't tappable on cards).
const SORT_OPTIONS: { field: keyof UploadRow; label: string }[] = [
  { field: "uploadDate", label: "Date" },
  { field: "duration", label: "Duration" },
  { field: "views24h", label: "Views 24h" },
  { field: "views48h", label: "Views 48h" },
];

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

// Path 1 = blue, Path 2 = purple (per spec); further paths cycle through the rest
// of the palette so any number of automation paths get a distinct, stable colour.
const PATH_PALETTE: readonly string[] = [
  "bg-blue-900 text-blue-300",
  "bg-purple-900 text-purple-300",
  "bg-emerald-900 text-emerald-300",
  "bg-amber-900 text-amber-300",
  "bg-cyan-900 text-cyan-300",
  "bg-pink-900 text-pink-300",
];

function pathPillClass(path: number): string {
  if (!Number.isInteger(path) || path < 1) return "bg-gray-800 text-gray-300";
  return PATH_PALETTE[(path - 1) % PATH_PALETTE.length];
}

// The video kind is rendered as a subtle outlined chip so it reads as metadata
// distinct from the (solid) path pill. "unknown" (no Upload Key) renders nothing.
const KIND_META: Record<VideoKind, { label: string; chip: string } | null> = {
  recap: { label: "Recap", chip: "border-amber-700/60 text-amber-300" },
  preview: { label: "Preview", chip: "border-sky-700/60 text-sky-300" },
  stats: { label: "Stats", chip: "border-emerald-700/60 text-emerald-300" },
  rating: { label: "Rating", chip: "border-violet-700/60 text-violet-300" },
  unknown: null,
};

function KindChip({ kind }: { kind: VideoKind }) {
  const meta = KIND_META[kind];
  if (!meta) return null;
  return (
    <span
      className={`inline-block rounded border px-1.5 py-0.5 text-[11px] font-medium leading-none ${meta.chip}`}
    >
      {meta.label}
    </span>
  );
}

const KIND_FILTERS: { value: KindFilter; label: string }[] = [
  { value: "all", label: "All Types" },
  { value: "recap", label: "Recap" },
  { value: "preview", label: "Preview" },
  { value: "stats", label: "Stats" },
  { value: "rating", label: "Rating" },
];

export default function UploadsTable({
  uploads,
  pathFilter,
  onPathFilterChange,
  kindFilter,
  onKindFilterChange,
  sortField,
  sortDir,
  onSort,
}: UploadsTableProps) {
  // The set of paths actually present in the data, ascending — so Path 3, 4, …
  // get filter pills automatically as new automation paths start logging uploads.
  const availablePaths = useMemo(
    () => [...new Set(uploads.map((u) => u.path))].filter((p) => p >= 1).sort((a, b) => a - b),
    [uploads],
  );

  const rows = useMemo(() => {
    const filtered = uploads.filter(
      (u) =>
        (pathFilter === "all" || u.path === pathFilter) &&
        (kindFilter === "all" || u.kind === kindFilter),
    );

    const sorted = [...filtered].sort((a, b) => {
      const cmp = compareRows(a, b, sortField);
      return sortDir === "asc" ? cmp : -cmp;
    });

    return sorted;
  }, [uploads, pathFilter, kindFilter, sortField, sortDir]);

  return (
    <section aria-label="Upload log">
      {/* Filter bar — path pills are generated from the data so any number of
          paths is supported; the count stays on the right. */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by path">
          <FilterPill active={pathFilter === "all"} onClick={() => onPathFilterChange("all")}>
            All Paths
          </FilterPill>
          {availablePaths.map((path) => (
            <FilterPill
              key={path}
              active={pathFilter === path}
              onClick={() => onPathFilterChange(path)}
            >
              Path {path}
            </FilterPill>
          ))}
        </div>
        <span className="shrink-0 text-sm text-gray-400">
          {rows.length} video{rows.length === 1 ? "" : "s"}
        </span>
      </div>

      {/* Recap / preview filter — separate row so it reads as a distinct axis. */}
      <div
        className="mb-3 flex flex-wrap gap-2"
        role="group"
        aria-label="Filter by video type"
      >
        {KIND_FILTERS.map((f) => (
          <FilterPill
            key={f.value}
            active={kindFilter === f.value}
            onClick={() => onKindFilterChange(f.value)}
          >
            {f.label}
          </FilterPill>
        ))}
      </div>

      {/* Mobile sort control — table headers handle sorting at sm+. */}
      <div className="mb-3 flex items-center gap-2 sm:hidden">
        <label htmlFor="upload-sort" className="text-xs uppercase tracking-widest text-gray-400">
          Sort
        </label>
        <select
          id="upload-sort"
          value={sortField as string}
          onChange={(e) => onSort(e.target.value as keyof UploadRow)}
          className="flex-1 rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.field as string} value={opt.field as string}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onSort(sortField)}
          aria-label={`Toggle sort direction (currently ${sortDir === "asc" ? "ascending" : "descending"})`}
          className="rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-300 transition-colors hover:text-white"
        >
          {sortDir === "asc" ? "↑ Asc" : "↓ Desc"}
        </button>
      </div>

      {/* Card list — mobile only. */}
      <ul className="flex flex-col gap-3 sm:hidden">
        {rows.length === 0 ? (
          <li className="rounded-xl border border-gray-800 bg-gray-900 px-4 py-10 text-center text-sm text-gray-400">
            {emptyMessage(pathFilter, kindFilter)}
          </li>
        ) : (
          rows.map((row) => (
            <li
              key={row.videoId}
              className="rounded-xl border border-gray-800 bg-gray-900 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-white">{row.title}</p>
                <a
                  href={`https://youtube.com/watch?v=${row.videoId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Watch "${row.title}" on YouTube`}
                  className="shrink-0 text-lg leading-none text-red-500 transition-colors hover:text-red-400"
                >
                  ▶
                </a>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-400">
                <span
                  className={`rounded px-2 py-0.5 font-medium ${pathPillClass(row.path)}`}
                >
                  Path {row.path}
                </span>
                <KindChip kind={row.kind} />
                <span>{formatDate(row.uploadDate)}</span>
                <span className="tabular-nums">{formatDuration(row.duration)}</span>
              </div>

              <p className="mt-2 text-xs text-gray-400">
                {row.homeTeam} vs {row.awayTeam}
                {row.venue ? ` · ${row.venue}` : ""}
              </p>

              <div className="mt-3 flex gap-6 text-xs">
                <div>
                  <span className="block uppercase tracking-widest text-gray-400">24h</span>
                  <span className="tabular-nums text-white">
                    {row.views24h === null ? "—" : formatNumber(row.views24h)}
                  </span>
                </div>
                <div>
                  <span className="block uppercase tracking-widest text-gray-400">48h</span>
                  <span className="tabular-nums text-white">
                    {row.views48h === null ? "—" : formatNumber(row.views48h)}
                  </span>
                </div>
              </div>
            </li>
          ))
        )}
      </ul>

      {/* Table — sm and up. */}
      <div className="hidden overflow-x-auto rounded-xl border border-gray-800 bg-gray-900 sm:block">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr className="bg-gray-800 text-xs uppercase tracking-widest text-gray-400">
              <SortHeader field="uploadDate" {...{ sortField, sortDir, onSort }}>
                Date
              </SortHeader>
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Path</th>
              <th className="px-4 py-3 font-medium">Type</th>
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
                <td colSpan={10} className="px-4 py-10 text-center text-sm text-gray-400">
                  {emptyMessage(pathFilter, kindFilter)}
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
                      className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${pathPillClass(row.path)}`}
                    >
                      Path {row.path}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {row.kind === "unknown" ? (
                      <span className="text-gray-600">—</span>
                    ) : (
                      <KindChip kind={row.kind} />
                    )}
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

/** Empty-state copy that reflects whichever filters are narrowing the list. */
function emptyMessage(pathFilter: PathFilter, kindFilter: KindFilter): string {
  if (pathFilter === "all" && kindFilter === "all") return "No uploads logged yet.";
  const parts: string[] = [];
  if (kindFilter !== "all") parts.push(kindFilter); // "recap" / "preview"
  if (pathFilter !== "all") parts.push(`Path ${pathFilter}`);
  return `No ${parts.join(" ")} uploads yet.`;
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
      className={`rounded-full px-4 py-2 text-sm transition-colors sm:py-1 ${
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
