# The 90th — Dashboard

A private, read-only monitoring dashboard for **The 90th** YouTube Shorts channel
([@Watch90th](https://youtube.com/@Watch90th)). Mobile-first, installable as a PWA, and gated
behind a password. Built for the channel owner to answer three questions at a glance:

1. **Are we growing?** — live channel stats (subscribers toward the 1,000 monetization goal,
   total views, videos published, avg views per Short) from the YouTube Data API v3.
2. **Is the automation running?** — latest execution status of the **published** n8n workflows,
   auto-discovered by name (any `Path N - …`, e.g. `Path 1 - Match Preview`, plus
   `View Count Tracker`). Unpublished/paused workflows are hidden until republished.
3. **What shipped?** — the full upload log, read from a Google Sheet via a service account.

All data is fetched **server-side on each request** through internal `/api/*` routes; the client
never talks to Google / n8n directly. There is no database, no ORM, and no component library.

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript (strict) |
| Styling | Tailwind v4 (CSS `@theme` in `app/globals.css` — no JS config) |
| Runtime | React 19 |
| Google APIs | `googleapis` (Sheets) |
| Data fetching | Native `fetch` (YouTube, n8n); `googleapis` (Sheets) |
| Auth | Cookie session, HMAC-signed (Web Crypto, no deps) |
| Hosting | Vercel |

## Local development

```bash
npm install
npm run dev      # Turbopack dev server on :3000
npm run lint     # eslint — must be clean before committing
npm run build    # production build — must pass before a PR
```

Requires a populated `.env.local` (see **Environment variables** below). With the dev server
running, smoke-test the APIs (after logging in, or these return 401 by design):

```bash
curl localhost:3000/api/{channel-stats,uploads,workflow-status}
```

## Environment variables

Set these in `.env.local` locally **and** in Vercel → Project Settings → Environment Variables.

| Var | Notes |
|---|---|
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Full service-account key as a **single-line** JSON string. Parsed at runtime. |
| `GOOGLE_SHEET_ID` | The upload-log spreadsheet ID. |
| `GOOGLE_SHEET_TAB` | Optional, defaults to `Sheet1`. The upload log lives on `Sheet1`. |
| `YOUTUBE_API_KEY` | YouTube Data API v3 key. |
| `YOUTUBE_CHANNEL_ID` | Channel ID (starts with `UC`). |
| `N8N_BASE_URL` | n8n REST API base URL. |
| `N8N_API_KEY` | Sent as the `X-N8N-API-KEY` header. |
| `DASHBOARD_USER` / `DASHBOARD_PASSWORD` | The single login the `/login` page checks (constant-time compare). |
| `SESSION_SECRET` | Long random string (e.g. `openssl rand -hex 32`) — HMAC key signing the `the90th_session` cookie. |

> 🔒 The service-account key file (`the90th-automation-*.json`) is a live private key and is
> git-ignored. Never commit it.

## Deploying to Vercel

1. Push the repo to GitHub (`akpersad/the90th-dashboard`).
2. In Vercel: **New Project → Import Git Repository**. Framework preset auto-detects as Next.js.
3. **Before the first deploy**, add **all** environment variables above (every value, including
   `DASHBOARD_USER`, `DASHBOARD_PASSWORD`, and `SESSION_SECRET`). Missing auth vars will lock you
   out; a missing `SESSION_SECRET` breaks cookie signing.
4. Deploy. The `proxy` (Next 16 middleware) runs automatically and gates every page/route except
   `/login`, `/api/auth/*`, and the PWA/static assets.
5. On the iPhone: open the deployed URL in Safari, sign in, then **Share → Add to Home Screen** to
   install the standalone PWA.

## Project layout

```
app/
  page.tsx                  Dashboard (client; parallel fetch, visibility-aware 60s poll)
  login/page.tsx            Branded login form
  layout.tsx                Metadata, viewport, safe-area padding
  globals.css               Tailwind v4 @theme tokens, focus ring, motion
  manifest.ts               PWA manifest
  icon.tsx / apple-icon.tsx Branded "90" icons generated via next/og
  api/                      channel-stats · uploads · workflow-status · auth/{login,logout}
components/                 WorkflowStatus · StatsRow · UploadsTable · RefreshButton
lib/                        youtube · sheets · n8n · auth · format · brand-mark
proxy.ts                    Auth gate (Next 16 middleware)
PRODUCT.md / DESIGN.md      Design context (impeccable)
```

Server-only secrets stay in `lib/*`, called exclusively from `app/api/*/route.ts`.
`HANDOFF.md` is the cross-phase build log; `CLAUDE.md` / `AGENTS.md` hold durable project facts.
