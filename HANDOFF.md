# HANDOFF

Cross-phase memory for the The 90th dashboard build. **Read this first; update it at the end of
every phase.** See `CLAUDE.md` for durable project facts (stack, env, data-layer specifics).

Phases ship one branch at a time → PR → context reset → next phase.

---

## ✅ Phase 1 — Data layer & functional dashboard  (COMPLETE)

**Branch:** `phase-1-data-layer` (off `main`).

### What was built
- **Types** — `types/index.ts` (`ChannelStats`, `UploadRow`, `WorkflowHealth`, `WorkflowExecutionStatus`, `ApiError`).
- **Lib helpers** — `lib/format.ts` (number/duration/date/clock/relative-time), `lib/youtube.ts`,
  `lib/sheets.ts`, `lib/n8n.ts`.
- **API routes** (all `force-dynamic`) — `app/api/channel-stats`, `/uploads`, `/workflow-status`.
- **UI** — `app/page.tsx` (client; parallel fetch, 60 s auto-refresh, loading/error states,
  filter + sort state), `components/`: `RefreshButton`, `WorkflowStatus`, `StatsRow`, `UploadsTable`.
- **Theme/layout** — `app/globals.css` (Tailwind v4 `@theme`, system font, dark, safe-area prep,
  reduced-motion), `app/layout.tsx` (correct metadata/title, viewport `themeColor` + `viewportFit:cover`, safe-area padding).
- **Config** — `next.config.ts` pins `turbopack.root` (a stray `../package-lock.json` was mis-inferring the workspace root).

### Setup done
- `.env.local` `GOOGLE_SERVICE_ACCOUNT_JSON` populated (single-line) from the key file.
- `the90th-automation-*.json` added to `.gitignore` (live private key — never commit).
- `googleapis` installed. Removed create-next-app scaffold svgs from `public/`.
- **Design skills installed** (commit `a0a6915`): `ui-ux-pro-max` + `ckm:*` suite,
  `emil-design-eng`, `impeccable`. impeccable also registered a **`PostToolUse` hook**
  (`.claude/settings.local.json`) that runs its design detector after Edit/Write on UI files.
  Skill content is git-ignored; `skills-lock.json` is tracked for reproducibility.
  Newly-installed skills register on the **next session start** — they'll be live in the Phase 2 session.

### Verified against LIVE APIs (dev server)
- `channel-stats` → 6 subs / 3,601 views / 16 videos / 225 avg. ✅
- `uploads` → 17 rows, correct shape. ✅
- `workflow-status` → Path 1 success, Path 2 **error w/ real message**, View Count Tracker success. ✅
- `npm run lint` clean, `npm run build` passes.

### Decisions / discoveries (also in CLAUDE.md)
- Sheet tab is `Sheet1`, not the spec's `The 90th - Upload Log`. Range is now `${GOOGLE_SHEET_TAB ?? "Sheet1"}!A2:K`.
- n8n executions need a workflowId→name lookup + a detail fetch for error messages (see CLAUDE.md).
- Auth/PWA/mobile/elevated-design choices confirmed with the user (see "Confirmed product decisions").
- **`page.tsx` skeletons show on first load only** (`loading`); auto-refresh uses a separate
  `refreshing` flag so the UI doesn't flash skeletons every 60 s.

### Known gaps left for later (intentional)
- No auth yet — dashboard is wide open. → Phase 2.
- `UploadsTable` is a wide table with horizontal scroll on mobile — needs a card layout. → Phase 2.
- No PWA manifest/icons yet. → Phase 2.
- Design is clean but not yet polished/audited; no real empty-vs-error distinction tuning. → Phase 3.

---

## ✅ Phase 2 — Access gate, PWA, mobile-first  (COMPLETE)

**Branch:** `phase-2-auth-pwa-mobile` (off `main`).

### What was built
- **Auth (cookie login).**
  - `lib/auth.ts` — Web Crypto HMAC-SHA256 sign/verify of a `${payload}.${sig}` token
    (payload = base64url `{sub, exp}`); constant-time compares for both credentials and signature.
    No deps, no session store. 30-day expiry ("stay logged in").
  - `app/api/auth/login/route.ts` (POST) — validates against `DASHBOARD_USER`/`DASHBOARD_PASSWORD`,
    sets a **signed, httpOnly, secure(prod), sameSite=lax** `the90th_session` cookie.
  - `app/api/auth/logout/route.ts` (POST) — expires the cookie.
  - `app/login/page.tsx` — branded, mobile-first login form (client fetch + inline error).
  - `proxy.ts` — **renamed from `middleware.ts` in Next 16** (exports `proxy`, Node runtime).
    Matcher protects everything except `api/auth`, `/login`, and PWA/static assets; redirects
    pages to `/login`, returns 401 JSON for `/api/*`.
  - Header gained a **Sign out** button (`app/page.tsx`).
- **PWA (installable, standalone, no offline).**
  - `app/manifest.ts` — standalone, portrait, `#030712` theme/bg, icons.
  - Icons generated **in code via `next/og` ImageResponse** (no binary PNGs committed; `sips`
    can't rasterize SVG): `lib/brand-mark.tsx` ("90", white 9 / red 0, red-glow dark field, maskable-safe
    padding) → `app/icon.tsx` (512) + `app/apple-icon.tsx` (180). Served at `/icon`, `/apple-icon`.
  - `layout.tsx` — added `manifest`, `appleWebApp` (capable/title/`black-translucent`) metadata.
    Next 16 emits the modern standard `mobile-web-app-capable` (Apple deprecated the `apple-` prefix;
    current iOS honors the standard name + manifest `display:standalone`). Safe-area padding already present.
- **Mobile-first rework.**
  - `UploadsTable` — **stacked card list under `sm`**, table at `sm+`. Added a mobile sort
    `<select>` + direction toggle (headers stay clickable at sm+). Filter pills wrap, bigger tap targets.
  - Header wraps; wordmark now "THE **90TH**" with red accent.
- **Tooling:** `eslint.config.mjs` now ignores `.agents/**`, `.codex/**`, `.claude/**`
  (git-ignored vendored design-skill scripts that were throwing `no-require-imports` errors).

### Verified (dev server, live)
- Unauthed `/` → 307 → `/login`; unauthed `/api/*` → 401. ✅
- Bad login → 401; good login → 200 + correct `Set-Cookie` (HttpOnly, SameSite=lax, 30-day Max-Age). ✅
- Authed `/` → 200; authed `/api/channel-stats` → 200 live data. ✅
- `/manifest.webmanifest` → 200 JSON; `/icon` + `/apple-icon` → 200 image/png (public, not gated). ✅
- `<head>`: theme-color, manifest link, apple icons, web-app-capable all injected. ✅
- `npm run lint` clean; `npm run build` passes (proxy detected, icons/manifest static).

### Env added (`.env.local`, must also be set in Vercel)
`DASHBOARD_USER` (=`admin` locally), `DASHBOARD_PASSWORD` (random), `SESSION_SECRET` (random hex).
See CLAUDE.md env table.

### Not done in Phase 2 (deferred to Phase 3, as planned)
- Design-skill polish pass (`/impeccable init` + audit, `emil` motion). Phase 2 kept the layout
  functional + responsive; Phase 3 is the dedicated polish/a11y phase.
- On-device test at 390×844 (verified via responsive code + curl, not a real iPhone yet).
- Old scaffold `app/favicon.ico` is still linked alongside the new `/icon` (harmless).

## ✅ Phase 3 — Polish, a11y & deploy-prep  (COMPLETE — deploy is the remaining manual step)

**Branch:** `phase-3-polish-deploy` (off `main`). Carried over the one uncommitted WIP edit from
Phase 2: `WorkflowStatus` timestamp switched from `formatRelativeTime` → `formatDate` (absolute
date, deliberate — kept).

### Design context (impeccable)
- Ran `/impeccable init`. Wrote **`PRODUCT.md`** (register: product; users/purpose/personality/
  anti-references/principles/a11y) and **`DESIGN.md`** (the existing dark + red-signal visual
  system, tokens, components, motion). These anchor any future design work.

### What was built / changed
- **Subscriber goal progress** (`StatsRow`) — the Subscribers card now shows a thin red progress
  bar toward the 1,000-sub monetization goal (`role="progressbar"`, min 1.5% visible width so a
  tiny count still reads). Sub-label now "`6 of 1,000 needed`". Directly serves the owner's #1 question.
- **Honest stale-data banner** (`page.tsx`) — previously, if a *background* refresh failed while
  data was already on screen, `error` was set but **never shown** (the full-screen error only
  triggers when there's no data). Added a `role="alert"` inline banner ("Couldn't refresh — showing
  the last data we have") with a Retry button for that case.
- **Full-screen hard-error state** redesigned — icon + heading + reassurance copy + Try Again
  (shows "Trying…" while in flight). Animates in.
- **Calm entrance motion** — added an `enter` keyframe (fade + 6px rise, ~220ms ease-out) in
  `globals.css`; applied once to the data region when it swaps from skeletons → data (keyed on
  `loading`). No stagger, no page-load choreography (product register). Reduced-motion already
  collapses it globally.
- **Screen-reader status** — added an `sr-only` `role="status" aria-live="polite"` region
  announcing "Refreshing…" / "Dashboard updated at <time>".
- **Workflow error legibility on mobile** — error message was `truncate` + `title` (hover only),
  unreadable on the iPhone (primary device). Changed to `line-clamp-3` so the message is actually
  visible on touch.
- **Contrast pass (WCAG AA)** — bumped informational `text-gray-500` (≈3.6:1 at `text-xs`, fails
  AA) → `text-gray-400` (≈5.9:1, passes) across header "Last updated", workflow timestamps, stat
  sub-label, uploads count / sort label / 24h-48h labels / empty states, and the login subtitle.
  Status-color labels left as the semantic system intends.
- **Better empty-state copy** — "No uploads to show." → context-aware "No uploads logged yet." /
  "No Path N uploads yet." (mobile cards + desktop table).
- **Visibility-aware polling** (`page.tsx`) — the 60s poll now skips while the tab/PWA is hidden
  (saves YouTube API quota + n8n calls) and refreshes immediately on `visibilitychange` → visible,
  so a reopened PWA shows fresh numbers. `inFlight` guard prevents double-fetch.
- **Removed the stale scaffold `app/favicon.ico`** — the branded "90" `app/icon.tsx` is now the
  single icon. `/favicon.ico` 404s (harmless; browsers use the `<link rel="icon">` → `/icon`).

### Verified (dev server, live APIs)
- `npm run lint` clean; `npm run build` passes (TS strict). Fixed one TS error (typed the
  `StatsRow` loading-fallback objects as `StatCard` so optional `progress` is in the union).
- Routes: `/login` 200; unauthed `/` → 307 `/login`; unauthed `/api/*` → 401; `/icon` →
  200 image/png; `/favicon.ico` → 404 (expected). Authed `/` 200; live `channel-stats`
  (6 subs / 3,601 views / 17 videos / 212 avg) and `workflow-status` (all success) return correctly.

### ⏳ Remaining: the actual Vercel deploy (needs the owner's Vercel account)
This is the one step that can't be done from here — it requires the user's Vercel auth and putting
**secrets** into Vercel. Steps (also in `README.md` → *Deploying to Vercel*):
1. `git push -u origin phase-3-polish-deploy`, open PR, merge to `main`.
2. Vercel → New Project → Import `akpersad/the90th-dashboard`.
3. Set **all** env vars (CLAUDE.md table) **before first deploy** — incl. `DASHBOARD_USER`,
   `DASHBOARD_PASSWORD`, `SESSION_SECRET`, optional `GOOGLE_SHEET_TAB`. Missing auth/secret vars
   lock you out or break cookie signing.
4. Deploy, confirm the `proxy` gate runs, test PWA install on the iPhone (Share → Add to Home Screen).

## ✅ Phase 4 — Recap/preview + dynamic workflows  (COMPLETE)

**Branch:** `feature/recap-preview-and-dynamic-workflows` (off `main`).

### What was built
- **Recap vs preview (`VideoKind`).** New `kind: "recap" | "preview" | "unknown"` on `UploadRow`
  (`types/index.ts`), inferred in `lib/sheets.ts` (`inferKind`) from the Upload Key — keys look like
  `fixture-1539002-recap` / `fixture-1489383-preview`; empty/old keys → `unknown`. Surfaced in
  `UploadsTable` as a subtle outlined chip (recap = amber, preview = sky) next to the path pill on
  mobile cards and as a new **Type** column on desktop. Added an **All Types / Recap / Preview**
  filter row; filtering is path AND kind. Empty-state copy reflects both filters.
- **Dynamic n8n workflow watching.** `lib/n8n.ts` no longer hardcodes the 3 workflow names. It now
  reads every workflow from n8n and resolves the watched set (`resolveWatchedNames`):
  - Default: auto-discover any workflow whose name starts with `"Path "` (→ Path 1, 2, 3 … appear
    with **zero code change**), sorted by path number, plus configured extras (`View Count Tracker`).
  - `active`/inactive is deliberately NOT a filter (a paused Path 2 still shows; junk like the
    inactive "My workflow" is excluded because it doesn't match the prefix and isn't an extra).
    **⚠️ Superseded in Phase 5 — the watched set is now filtered to active (published) workflows.**
  - Env overrides (all optional): `N8N_WORKFLOW_PREFIX`, `N8N_EXTRA_WORKFLOWS` (comma list),
    `N8N_WATCHED_WORKFLOWS` (comma list = full manual allow-list, disables auto-discovery).
  - Bumped the executions fetch `limit` 100 → 250 so a high-frequency workflow can't push a quieter
    path's latest run out of the window.
- **UI scales to N.** `WorkflowStatus` grid is now `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`
  (cards wrap, any count lays out cleanly); skeleton count is a `SKELETON_COUNT` const. `UploadsTable`
  path filter pills + pill colours are generated from the data (`PATH_PALETTE` cycles; Path 1 = blue,
  2 = purple per spec, then emerald/amber/cyan/pink), so new paths get a distinct, stable colour.

### Answer to the owner's question
New n8n paths are picked up **automatically** — just name them `Path 3 - …`, `Path 4 - …` in n8n.
No code or env change needed. (Use the env overrides only if you want manual control or a different
naming convention.)

### Verified (dev server, live APIs)
- `workflow-status` → auto-discovered Path 1 / Path 2 / View Count Tracker, excluded inactive
  "My workflow". ✅
- `uploads` → kind parsed correctly (live: 6 recap / 2 preview / 11 unknown across 19 rows). ✅
- `npm run lint` clean; `npm run build` passes (TS strict).

### Env added (optional — all have safe defaults; document in Vercel if used)
`N8N_WORKFLOW_PREFIX`, `N8N_EXTRA_WORKFLOWS`, `N8N_WATCHED_WORKFLOWS`. See CLAUDE.md env table.

---

## ✅ Phase 5 — Stats/rating kinds + published-only workflows  (COMPLETE)

**Branch:** `feat/new-video-kinds-active-workflows` (off `main`).

### What was built
- **New video kinds: `stats` + `rating`.** The Upload Key now also carries `stats-…` /
  `rating-…` keys (e.g. `stats-1489381`, `rating-1489382`). Extended `VideoKind` to
  `"recap" | "preview" | "stats" | "rating" | "unknown"` (`types/index.ts`); `inferKind`
  (`lib/sheets.ts`) matches `stats`/`rating` after `recap`/`preview` (case-insensitive,
  `includes`). `UploadsTable` adds chips (stats = emerald, rating = violet — distinct from
  recap = amber, preview = sky) and **Stats / Rating** filter pills. Empty-state copy and the
  unknown-renders-nothing logic already generalised, so no other UI changes.
- **Published-only workflow health.** `lib/n8n.ts` now hides unpublished/paused workflows.
  Replaced `getWorkflowNameToId` with `getWorkflows` (returns `{name, id, active}`);
  `getWorkflowHealth` resolves the watched set against all workflows, then filters to
  `active === true`. Applies to **both** auto-discovery and the explicit `N8N_WATCHED_WORKFLOWS`
  allow-list. This reverses the Phase 4 "inactive still shows" behaviour.
  - **Note on semantics:** `active` (published toggle) is independent of execution `status`. A
    *failed* run keeps `active: true` → still shows on the board as **error/red** with its message.
    Only a workflow explicitly turned off in n8n disappears.

### Verified
- `npm run lint` clean; `npm run build` passes (TS strict).

### Docs updated
- `CLAUDE.md` (data-layer n8n note + Upload Key kind list), `README.md` (workflow bullet),
  this file.

---

## Pending / open items
- **Design skills:** ✅ installed (see "Setup done"). To reinstall on a fresh clone:
  ```
  npx skills add nextlevelbuilder/ui-ux-pro-max-skill
  npx skills add emilkowalski/skill
  npx impeccable@latest && npx impeccable install
  ```
- **Push + PR:** Phase 1 (PR #1) and Phase 2 (PR #2) are merged to `main`. Phase 3 lives on
  `phase-3-polish-deploy`. Remote `origin` = `akpersad/the90th-dashboard`. Push with
  `git push -u origin phase-3-polish-deploy`, then open the PR.
  **Before deploy:** set all env vars (incl. `DASHBOARD_USER`, `DASHBOARD_PASSWORD`,
  `SESSION_SECRET`) in Vercel — see README → *Deploying to Vercel*.

## Confirmed product decisions (from kickoff Q&A)
- **Auth:** cookie login page (not HTTP Basic).
- **PWA:** installable + standalone, **no** service-worker/offline caching.
- **Design skills:** lean set — impeccable + ui-ux-pro-max + emil-design-eng.
- **Design latitude:** elevate from the spec's dark+red base (not literal, not from-scratch).

## Open notes
- `npm audit` shows 2 moderate (PostCSS, dev-only transitive). "Fix" would downgrade Next to 9.x —
  ignored deliberately.
