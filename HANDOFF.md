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

## ⏳ Phase 3 — Polish, a11y & deploy  (NOT STARTED)
- `impeccable audit`/`critique` + `emil` motion pass; refine micro-interactions, empty/error states.
- Accessibility sweep (focus order, labels, contrast, reduced-motion already scaffolded).
- Performance/Lighthouse on mobile; verify no client over-fetching; consider request de-dupe.
- **Vercel deploy**: import repo, set all env vars (incl. `GOOGLE_SHEET_TAB` optional, `DASHBOARD_*`,
  `SESSION_SECRET`), confirm middleware runs, test PWA install on the iPhone. Update `README.md`.

---

## Pending / open items
- **Design skills:** ✅ installed (see "Setup done"). To reinstall on a fresh clone:
  ```
  npx skills add nextlevelbuilder/ui-ux-pro-max-skill
  npx skills add emilkowalski/skill
  npx impeccable@latest && npx impeccable install
  ```
- **Push + PR:** Phase 1 merged to `main` (PR #1). Phase 2 lives on `phase-2-auth-pwa-mobile`
  (committed locally). Remote `origin` = `akpersad/the90th-dashboard`. Push with
  `git push -u origin phase-2-auth-pwa-mobile`, then open the PR.
  **Before deploy:** set `DASHBOARD_USER`, `DASHBOARD_PASSWORD`, `SESSION_SECRET` in Vercel.

## Confirmed product decisions (from kickoff Q&A)
- **Auth:** cookie login page (not HTTP Basic).
- **PWA:** installable + standalone, **no** service-worker/offline caching.
- **Design skills:** lean set — impeccable + ui-ux-pro-max + emil-design-eng.
- **Design latitude:** elevate from the spec's dark+red base (not literal, not from-scratch).

## Open notes
- `npm audit` shows 2 moderate (PostCSS, dev-only transitive). "Fix" would downgrade Next to 9.x —
  ignored deliberately.
