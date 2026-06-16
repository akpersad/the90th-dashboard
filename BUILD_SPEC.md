# The 90th — Dashboard Build Spec
*For use in a Claude Code session. Build this exactly as described.*

---

## Project Overview

A Next.js monitoring dashboard for The 90th YouTube Shorts channel (@Watch90th). Displays live channel stats pulled from the YouTube Data API, a full upload history pulled from a Google Sheets log, and live execution health for all three n8n automation workflows. The dashboard is read-only -- no writes, no auth, no user sessions.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS |
| Google APIs | `googleapis` npm package |
| Data fetching | Native `fetch` for YouTube and n8n APIs; `googleapis` for Sheets |
| Deployment target | Vercel |

No component library. No ORM. No database. All data is fetched server-side on each request via Next.js API routes.

---

## Environment Variables

These must be present in `.env.local` locally and in Vercel Project Settings for production.

```
GOOGLE_SERVICE_ACCOUNT_JSON={"type":"service_account","project_id":"...entire JSON key contents as a single line..."}
GOOGLE_SHEET_ID=your_sheet_id_here
YOUTUBE_API_KEY=your_youtube_data_api_key_here
YOUTUBE_CHANNEL_ID=your_channel_id_starting_with_UC
N8N_BASE_URL=https://n8n-production-d65ca.up.railway.app
N8N_API_KEY=your_n8n_api_key_here
```

`GOOGLE_SERVICE_ACCOUNT_JSON` is the full contents of the service account JSON key file downloaded from Google Cloud Console. Store the entire object as a single string (no line breaks). Parse it at runtime with `JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON!)`.

---

## Project Structure

```
the90th-dashboard/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                  ← Main dashboard page
│   └── api/
│       ├── channel-stats/
│       │   └── route.ts          ← YouTube channel statistics
│       ├── uploads/
│       │   └── route.ts          ← Google Sheets upload log
│       └── workflow-status/
│           └── route.ts          ← n8n execution health
├── components/
│   ├── StatsRow.tsx
│   ├── WorkflowStatus.tsx
│   ├── UploadsTable.tsx
│   └── RefreshButton.tsx
├── lib/
│   ├── youtube.ts                ← YouTube API helper
│   ├── sheets.ts                 ← Google Sheets helper
│   ├── n8n.ts                    ← n8n API helper
│   └── format.ts                 ← Shared formatting utilities
├── types/
│   └── index.ts                  ← Shared TypeScript interfaces
├── .env.local
├── tailwind.config.ts
└── next.config.ts
```

---

## TypeScript Interfaces

Define these in `types/index.ts`. All other files import from here.

```typescript
export interface ChannelStats {
  subscriberCount: number;
  totalViewCount: number;
  videoCount: number;
  avgViewsPerShort: number; // totalViewCount / videoCount, rounded to nearest integer
}

export interface UploadRow {
  uploadDate: string;        // ISO datetime string, e.g. "2026-06-16T11:08:33.760-04:00"
  videoId: string;
  title: string;
  path: number;              // 1 or 2
  homeTeam: string;
  awayTeam: string;
  venue: string;
  duration: number;          // seconds, may be decimal
  uploadKey: string;
  views24h: number | null;   // null if cell is empty
  views48h: number | null;   // null if cell is empty
}

export type WorkflowExecutionStatus = 'success' | 'error' | 'running' | 'unknown';

export interface WorkflowHealth {
  workflowName: string;
  status: WorkflowExecutionStatus;
  lastRunAt: string | null;   // ISO datetime string of most recent execution start
  errorMessage: string | null; // present only when status is 'error'
}
```

---

## Google Sheets Helper

`lib/sheets.ts`

```typescript
import { google } from 'googleapis';
import { UploadRow } from '@/types';

export async function getUploadRows(): Promise<UploadRow[]> {
  const credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON!);

  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
  });

  const sheets = google.sheets({ version: 'v4', auth });

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: process.env.GOOGLE_SHEET_ID!,
    range: 'The 90th - Upload Log!A2:K', // Skip header row
  });

  const rows = response.data.values ?? [];

  return rows
    .filter((row) => row[1]) // Must have a Video ID (column B)
    .map((row) => ({
      uploadDate: row[0] ?? '',
      videoId: row[1] ?? '',
      title: row[2] ?? '',
      path: parseInt(row[3] ?? '1', 10),
      homeTeam: row[4] ?? '',
      awayTeam: row[5] ?? '',
      venue: row[6] ?? '',
      duration: parseFloat(row[7] ?? '0'),
      uploadKey: row[8] ?? '',
      views24h: row[9] !== undefined && row[9] !== '' ? parseInt(row[9], 10) : null,
      views48h: row[10] !== undefined && row[10] !== '' ? parseInt(row[10], 10) : null,
    }));
}
```

---

## YouTube API Helper

`lib/youtube.ts`

```typescript
import { ChannelStats } from '@/types';

export async function getChannelStats(): Promise<ChannelStats> {
  const url = new URL('https://www.googleapis.com/youtube/v3/channels');
  url.searchParams.set('part', 'statistics');
  url.searchParams.set('id', process.env.YOUTUBE_CHANNEL_ID!);
  url.searchParams.set('key', process.env.YOUTUBE_API_KEY!);

  const res = await fetch(url.toString(), { next: { revalidate: 300 } }); // 5-min cache
  if (!res.ok) throw new Error(`YouTube API error: ${res.status}`);

  const data = await res.json();
  const stats = data.items?.[0]?.statistics;

  if (!stats) throw new Error('No channel statistics returned');

  const totalViewCount = parseInt(stats.viewCount ?? '0', 10);
  const videoCount = parseInt(stats.videoCount ?? '0', 10);

  return {
    subscriberCount: parseInt(stats.subscriberCount ?? '0', 10),
    totalViewCount,
    videoCount,
    avgViewsPerShort: videoCount > 0 ? Math.round(totalViewCount / videoCount) : 0,
  };
}
```

---

## n8n API Helper

`lib/n8n.ts`

The n8n REST API is queried with the `X-N8N-API-KEY` header. The three workflows to monitor are:
- `Path 1 - Match Preview`
- `Path 2 - FIFA Commentary`
- `View Count Tracker`

Strategy: fetch the 100 most recent executions in a single call, then group by workflow name to find the most recent execution for each of the three workflows.

```typescript
import { WorkflowHealth, WorkflowExecutionStatus } from '@/types';

const WATCHED_WORKFLOWS = [
  'Path 1 - Match Preview',
  'Path 2 - FIFA Commentary',
  'View Count Tracker',
];

export async function getWorkflowHealth(): Promise<WorkflowHealth[]> {
  const base = process.env.N8N_BASE_URL!;
  const key = process.env.N8N_API_KEY!;

  const url = new URL(`${base}/api/v1/executions`);
  url.searchParams.set('limit', '100');
  url.searchParams.set('includeData', 'false');

  const res = await fetch(url.toString(), {
    headers: { 'X-N8N-API-KEY': key },
    next: { revalidate: 0 }, // Always fresh
  });

  if (!res.ok) throw new Error(`n8n API error: ${res.status}`);

  const data = await res.json();
  const executions: any[] = data.data ?? [];

  // Build a map of workflowName -> most recent execution
  const latest = new Map<string, any>();

  for (const exec of executions) {
    const name: string = exec.workflowData?.name ?? exec.workflowName ?? '';
    if (!WATCHED_WORKFLOWS.includes(name)) continue;
    if (!latest.has(name)) {
      latest.set(name, exec); // executions are returned newest-first
    }
  }

  return WATCHED_WORKFLOWS.map((name) => {
    const exec = latest.get(name);

    if (!exec) {
      return {
        workflowName: name,
        status: 'unknown' as WorkflowExecutionStatus,
        lastRunAt: null,
        errorMessage: null,
      };
    }

    const status: WorkflowExecutionStatus =
      exec.status === 'success' ? 'success'
      : exec.status === 'error' ? 'error'
      : exec.status === 'running' ? 'running'
      : 'unknown';

    return {
      workflowName: name,
      status,
      lastRunAt: exec.startedAt ?? null,
      errorMessage: status === 'error' ? (exec.data?.resultData?.error?.message ?? 'Execution failed') : null,
    };
  });
}
```

---

## API Routes

### `app/api/channel-stats/route.ts`

```typescript
import { NextResponse } from 'next/server';
import { getChannelStats } from '@/lib/youtube';

export async function GET() {
  try {
    const stats = await getChannelStats();
    return NextResponse.json(stats);
  } catch (error) {
    console.error('channel-stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch channel stats' }, { status: 500 });
  }
}
```

### `app/api/uploads/route.ts`

```typescript
import { NextResponse } from 'next/server';
import { getUploadRows } from '@/lib/sheets';

export async function GET() {
  try {
    const rows = await getUploadRows();
    return NextResponse.json(rows);
  } catch (error) {
    console.error('uploads error:', error);
    return NextResponse.json({ error: 'Failed to fetch upload log' }, { status: 500 });
  }
}
```

### `app/api/workflow-status/route.ts`

```typescript
import { NextResponse } from 'next/server';
import { getWorkflowHealth } from '@/lib/n8n';

export async function GET() {
  try {
    const health = await getWorkflowHealth();
    return NextResponse.json(health);
  } catch (error) {
    console.error('workflow-status error:', error);
    return NextResponse.json({ error: 'Failed to fetch workflow status' }, { status: 500 });
  }
}
```

---

## Dashboard Page

`app/page.tsx`

This is a **client component** (`'use client'`). It fetches from all three API routes on mount and on a 60-second auto-refresh interval.

Behavior:
- On mount, fetch `/api/channel-stats`, `/api/uploads`, and `/api/workflow-status` in parallel via `Promise.all`
- Show a loading skeleton while fetching
- Show an error state if any fetch fails (with a retry button)
- Auto-refresh every 60 seconds
- Manual refresh button in the top right triggers an immediate re-fetch

State:
```typescript
const [channelStats, setChannelStats] = useState<ChannelStats | null>(null);
const [uploads, setUploads] = useState<UploadRow[]>([]);
const [workflowHealth, setWorkflowHealth] = useState<WorkflowHealth[]>([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);
const [pathFilter, setPathFilter] = useState<'all' | 1 | 2>('all');
const [sortField, setSortField] = useState<keyof UploadRow>('uploadDate');
const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
```

Page layout order (top to bottom):
1. Header bar
2. `WorkflowStatus` component
3. `StatsRow` component
4. `UploadsTable` component

---

## Layout

`app/layout.tsx`

- Dark background: `bg-gray-950`
- Set `<title>` to `The 90th — Dashboard`
- Set `<meta name="description">` to `Channel analytics for @Watch90th`
- No nav, no header beyond what's in the page itself
- Full-width, padded container: `max-w-7xl mx-auto px-6 py-8`

---

## Visual Design

### Theme
- Dark: `bg-gray-950` page background
- Card background: `bg-gray-900`
- Card border: `border border-gray-800`
- Primary accent: red -- `#ef4444` (`text-red-500`, `bg-red-500`)
- Text primary: `text-white`
- Text secondary: `text-gray-400`
- Font: System font stack (no Google Fonts import)

### Header
```
THE 90TH  ·  @Watch90th                          [↻ Refresh]  Last updated: 2:14 PM
```
- Left: "THE 90TH" in white, bold, large (`text-2xl font-bold tracking-wide`). " · " separator. "@Watch90th" in `text-gray-400`
- Right: Refresh button (outlined, small) + last refreshed timestamp in `text-gray-500 text-sm`

---

## WorkflowStatus Component

`components/WorkflowStatus.tsx`

Sits directly below the header, above the stats row. Displays the health of all three n8n workflows at a glance.

Props:
```typescript
interface WorkflowStatusProps {
  workflows: WorkflowHealth[];
  loading: boolean;
}
```

Layout: Three cards in a horizontal row (`grid grid-cols-1 md:grid-cols-3 gap-4`).

Each card:
- `bg-gray-900 border rounded-xl p-4`
- Border color changes based on status:
  - `success` → `border-green-800`
  - `error` → `border-red-700`
  - `running` → `border-yellow-700`
  - `unknown` → `border-gray-800`

Card contents:
- Top row: status indicator dot (left) + workflow name (right)
  - Dot colors: success = `bg-green-500`, error = `bg-red-500`, running = `bg-yellow-500 animate-pulse`, unknown = `bg-gray-600`
  - Workflow name in `text-white text-sm font-medium`
- Second row: status label in small text
  - success → `text-green-400 text-xs` "Last run succeeded"
  - error → `text-red-400 text-xs` "Last run failed"
  - running → `text-yellow-400 text-xs` "Currently running"
  - unknown → `text-gray-500 text-xs` "No executions found"
- Third row: relative timestamp in `text-gray-500 text-xs`
  - e.g. "3 minutes ago", "2 hours ago", "just now"
  - Use a helper that formats the ISO `lastRunAt` as a human-readable relative time
  - Show nothing if `lastRunAt` is null
- Fourth row (error only): error message in `text-red-400 text-xs italic` truncated to one line with `title` attribute for full message on hover

While loading, show three skeleton cards with `animate-pulse bg-gray-800 rounded-xl h-20`.

### Relative Time Helper

Add to `lib/format.ts`:

```typescript
export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}
```

---

## StatsRow Component

`components/StatsRow.tsx`

Four stat cards in a horizontal row (`grid grid-cols-2 md:grid-cols-4 gap-4`).

Each card:
- `bg-gray-900 border border-gray-800 rounded-xl p-5`
- Label in `text-gray-400 text-xs uppercase tracking-widest mb-1`
- Value in `text-white text-3xl font-bold`
- Optional sub-label below the value in `text-gray-500 text-xs`

| Card | Label | Value | Sub-label |
|---|---|---|---|
| 1 | Subscribers | Formatted integer (e.g. `6`) | `of 1,000 needed` |
| 2 | Total Views | Formatted integer (e.g. `4,320`) | `lifetime channel` |
| 3 | Videos Published | Integer | `Shorts uploaded` |
| 4 | Avg Views / Short | Formatted integer | `across all uploads` |

Format all large numbers with `toLocaleString('en-US')`.

Show a pulsing skeleton placeholder (`animate-pulse bg-gray-800 rounded`) for each card value while loading.

---

## UploadsTable Component

`components/UploadsTable.tsx`

Props:
```typescript
interface UploadsTableProps {
  uploads: UploadRow[];
  pathFilter: 'all' | 1 | 2;
  onPathFilterChange: (filter: 'all' | 1 | 2) => void;
  sortField: keyof UploadRow;
  sortDir: 'asc' | 'desc';
  onSort: (field: keyof UploadRow) => void;
}
```

### Filter Bar
Above the table, left-aligned:
```
[All Paths]  [Path 1]  [Path 2]        17 videos
```
- Pill buttons. Active pill: `bg-red-500 text-white`. Inactive: `bg-gray-800 text-gray-400 hover:bg-gray-700`
- Video count on the right in `text-gray-500 text-sm` -- reflects filtered count

### Table
Full-width, no horizontal scroll on desktop. On mobile, allow horizontal scroll (`overflow-x-auto`).

Columns (in order):

| Column | Source Field | Notes |
|---|---|---|
| Date | `uploadDate` | Format as `Jun 16, 11:08 AM` -- use `toLocaleString` with options |
| Title | `title` | Truncate at 35 chars with ellipsis; full title on hover (`title` attribute) |
| Path | `path` | Render as a pill: Path 1 = `bg-blue-900 text-blue-300`, Path 2 = `bg-purple-900 text-purple-300` |
| Teams | `homeTeam` + `awayTeam` | `{homeTeam} vs {awayTeam}` |
| Venue | `venue` | Plain text |
| Duration | `duration` | Format as `0:54` (minutes:seconds, zero-padded seconds) |
| Views 24h | `views24h` | `—` if null; otherwise formatted integer |
| Views 48h | `views48h` | `—` if null; otherwise formatted integer |
| Link | `videoId` | "▶" icon as an anchor tag to `https://youtube.com/watch?v={videoId}`, opens in new tab |

### Sortable Columns
Clicking a column header sorts by that field. Clicking again reverses direction. Show `↑` or `↓` next to the active sort header. Sortable columns: Date, Duration, Views 24h, Views 48h.

### Table Styling
- `bg-gray-900 border border-gray-800 rounded-xl overflow-hidden`
- Header row: `bg-gray-800 text-gray-400 text-xs uppercase tracking-widest`
- Data rows: `border-t border-gray-800 text-sm text-white`
- Row hover: `hover:bg-gray-800/50`
- Even/odd striping: none (hover highlight is sufficient)
- Default sort: `uploadDate` descending (most recent first)

---

## RefreshButton Component

`components/RefreshButton.tsx`

Props:
```typescript
interface RefreshButtonProps {
  onRefresh: () => void;
  loading: boolean;
}
```

- Outlined button: `border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 rounded-lg px-3 py-1.5 text-sm`
- Shows `↻ Refresh` normally; shows `↻ Refreshing...` with a spin animation (`animate-spin` on the icon) while loading
- Disabled while loading

---

## Loading and Error States

### Loading
While fetching, render:
- `WorkflowStatus` with three skeleton cards (pulsing gray rectangles)
- `StatsRow` with four skeleton cards (pulsing gray rectangles in place of numbers)
- `UploadsTable` replaced by a `bg-gray-900 border border-gray-800 rounded-xl` container with 8 skeleton rows

### Error
If any API call fails, render a centered error card:
```
Something went wrong fetching dashboard data.
[Try Again]
```
"Try Again" triggers an immediate re-fetch.

---

## Auto-Refresh

In `app/page.tsx`, after the initial fetch, set a `setInterval` with a 60-second delay that calls the same fetch function. Clear the interval on component unmount with `useEffect` cleanup. The `lastRefreshed` state updates to `new Date()` after every successful fetch.

---

## Formatting Helpers

`lib/format.ts`

```typescript
export function formatDuration(seconds: number): string {
  const totalSeconds = Math.round(seconds);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}
```

---

## next.config.ts

No special configuration required. Default Next.js 14 App Router setup.

---

## Installation Commands

```bash
npx create-next-app@latest the90th-dashboard \
  --typescript \
  --tailwind \
  --app \
  --no-src-dir \
  --import-alias "@/*"

cd the90th-dashboard
npm install googleapis
```

---

## Vercel Deployment

1. Push the repo to GitHub (`akpersad/the90th-dashboard`)
2. Import the repo in Vercel (New Project > Import Git Repository)
3. Framework preset: Next.js (auto-detected)
4. Add all six env vars in Project Settings > Environment Variables before the first deploy:
   - `GOOGLE_SERVICE_ACCOUNT_JSON`
   - `GOOGLE_SHEET_ID`
   - `YOUTUBE_API_KEY`
   - `YOUTUBE_CHANNEL_ID`
   - `N8N_BASE_URL`
   - `N8N_API_KEY`
5. Deploy

---

## What This Dashboard Does NOT Do

- No authentication or login
- No writes to Sheets or YouTube
- No Path 2 video processing controls
- No manual upload triggering
- Not a public page (no SEO concerns)
- No mobile-optimized layout beyond basic responsiveness