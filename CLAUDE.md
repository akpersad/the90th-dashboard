@AGENTS.md

# The 90th — Dashboard

A private, read-only monitoring dashboard for **The 90th** YouTube Shorts channel (@Watch90th).
It surfaces three things, each fetched server-side on demand:

1. **Channel stats** — YouTube Data API v3 (subscribers, views, video count, avg views/short).
2. **Upload log** — a Google Sheet read via a service account.
3. **Workflow health** — the three n8n automation workflows' latest execution status.

Primary consumer: the owner, on an **iPhone 13 Pro**, as an installed **PWA**. Mobile-first;
desktop is secondary. Hosted on **Vercel**, gated behind a password.

`BUILD_SPEC.md` is the functional source of truth. Look & feel is ours to design — the spec's
dark + red-accent palette is the *base* we elevate, not a literal class-for-class transcription.

## ⚠️ Stack reality (differs from BUILD_SPEC)

The repo was scaffolded with newer tooling than the spec assumes. **Build for what's installed:**

| Spec says | Actually installed |
|---|---|
| Next.js 14 | **Next.js 16.2.9** (App Router, Turbopack) |
| Tailwind v3 + `tailwind.config.ts` | **Tailwind v4** — CSS-based config via `@theme` in `app/globals.css`, no JS config file |
| — | **React 19.2.4** |

Per `AGENTS.md`, read `node_modules/next/dist/docs/` before writing Next code. Spec code samples
are not all copy-paste valid on 16/v4 — adapt them.

### Next 16 / React 19 gotchas already hit
- **Route Handlers are uncached/dynamic by default.** Ours set `export const dynamic = "force-dynamic"`.
- **`react-hooks/set-state-in-effect`** (lint) flags any function called synchronously in a
  `useEffect` body that can `setState` — even after `await`. `app/page.tsx` uses a documented
  `eslint-disable-next-line` for the legitimate fetch-on-mount-then-poll pattern.
- **CSS comments**: never put `*/` inside a comment body (e.g. `gray-*/red-*`) — it closes the comment early.

## Environment variables

Live in `.env.local` (already populated) and must be set in Vercel before deploy:

| Var | Notes |
|---|---|
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Full service-account key as a **single-line** JSON string. Sourced from `the90th-automation-8c04b91921ab.json`. Parsed at runtime with `JSON.parse`. |
| `GOOGLE_SHEET_ID` | The upload-log spreadsheet. |
| `GOOGLE_SHEET_TAB` | **Optional**, defaults to `Sheet1`. The actual upload log lives on `Sheet1` (the spec's `The 90th - Upload Log` tab does not exist). Set this if the tab is ever renamed. |
| `YOUTUBE_API_KEY` / `YOUTUBE_CHANNEL_ID` | Channel id starts with `UC`. |
| `N8N_BASE_URL` / `N8N_API_KEY` | n8n REST API, auth header `X-N8N-API-KEY`. |
| `N8N_WORKFLOW_PREFIX` | **Optional**, defaults to `Path `. Any n8n workflow whose name starts with this is auto-watched on the health board — so adding `Path 3 - …` needs no code change. |
| `N8N_EXTRA_WORKFLOWS` | **Optional**, defaults to `View Count Tracker`. Comma-separated exact names of non-path workflows to also watch. |
| `N8N_WATCHED_WORKFLOWS` | **Optional**. Comma-separated exact names — if set, an explicit allow-list that **disables** prefix auto-discovery (full manual control). |
| `DASHBOARD_USER` / `DASHBOARD_PASSWORD` | Phase 2 access gate. The single login the `/login` page checks against (constant-time compare). |
| `SESSION_SECRET` | Phase 2. HMAC key that signs the `the90th_session` cookie. Use a long random string (e.g. `openssl rand -hex 32`). |

🔒 **`the90th-automation-*.json` is a live private key and is git-ignored. Never commit it.**

## Data-layer specifics (learned from the live APIs)
- **Sheets**: data is on `Sheet1`, columns A:K = Upload Date, Video ID, Title, Path, Home Team,
  Away Team, Venue, Duration, Upload Key, Views 24h, Views 48h. We read `A2:K` (skip header) and
  drop rows with no Video ID. **Upload Key** encodes the video kind: keys look like
  `fixture-1539002-recap` / `fixture-1489383-preview` / `stats-1489381` / `rating-1489382`;
  `lib/sheets.ts#inferKind` derives `UploadRow.kind` (`recap`/`preview`/`stats`/`rating`/`unknown`)
  from it (empty key → `unknown`).
- **n8n**: the executions endpoint with `includeData=false` returns only `workflowId` (no name).
  `lib/n8n.ts` fetches `/api/v1/workflows` to map name→id, picks the newest execution per id, and
  for *errored* ones fetches `/api/v1/executions/{id}?includeData=true` to read the real message at
  `data.resultData.error.message`. The watched set is **resolved dynamically** (`resolveWatchedNames`):
  by default any workflow named `Path N - …` plus the `View Count Tracker` extra — so new paths
  appear with no code change. **Only published (active) workflows are shown** — the resolved watched
  set is filtered to `active === true`, so a paused/unpublished path drops off until republished;
  junk like the inactive `My workflow` is excluded by both the prefix and the active filter.
  Configurable via the `N8N_*` env vars above.

## Conventions
- TypeScript strict. Shared types in `types/index.ts`; all imports use the `@/*` alias.
- Server-only secrets stay in `lib/*` (called only from `app/api/*/route.ts`). The client page
  only ever talks to our own `/api/*` routes — never to Google/n8n directly.
- No component library, no DB, no ORM. Keep dependencies lean (`googleapis` is the only runtime add).
- Tailwind utilities for styling; semantic tokens/system-font stack defined in `app/globals.css`.

## Commands
```bash
npm run dev     # local dev (Turbopack) on :3000
npm run lint    # eslint — must be clean before committing
npm run build   # production build — must pass before a PR
```
Quick API smoke test (dev server running): `curl localhost:3000/api/{channel-stats,uploads,workflow-status}`.

## Design tooling
Installed skills (lean set): `ui-ux-pro-max` (+ `ckm:*` suite), `emil-design-eng`, `impeccable`.
Use them for the Phase 2/3 UI work — `/impeccable init` first to establish design context.
`impeccable` registered a **`PostToolUse` hook** (`.claude/settings.local.json`) that runs its
design detector after Edit/Write on UI files and surfaces findings as system reminders.
Skill content is git-ignored; `skills-lock.json` is tracked. Reinstall commands in `HANDOFF.md`.

## Workflow
Three phases, each on its own branch → PR → context reset. **`HANDOFF.md` is the cross-phase
memory — read it first, and update it at the end of every phase.**
