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

## ⏳ Phase 2 — Access gate, PWA, mobile-first  (NOT STARTED)

**Suggested branch:** `phase-2-auth-pwa-mobile` off updated `main` (after Phase 1 PR merges).

1. **Password gate (cookie login page — user's choice).**
   - `/login` page (styled) → POST to a route handler that compares against env creds
     (`DASHBOARD_USER` / `DASHBOARD_PASSWORD`, add to `.env.local` + Vercel) and sets a **signed,
     httpOnly, secure, sameSite=lax** cookie. Sign with a `SESSION_SECRET` env var.
   - `middleware.ts` protects everything except `/login`, the auth route, and PWA/static assets.
   - "Stay logged in" friendly (long-lived cookie); include a logout affordance.
   - No new heavy deps — use Web Crypto (HMAC) for signing; keep it lean.
2. **PWA (installable, no offline — user's choice).**
   - `app/manifest.ts` (or `manifest.webmanifest`): name, short_name, `display: "standalone"`,
     `theme_color`/`background_color: #030712`, start_url, icons.
   - iOS icons: `apple-touch-icon` (180×180), maskable 192/512 PNGs in `public/`. Design a simple
     "90" / brand mark. `apple-mobile-web-app-*` meta as needed (check Next 16 metadata docs).
   - Confirm `viewportFit: cover` + safe-area padding already in `layout.tsx` behave on device.
3. **Mobile-first rework.**
   - `UploadsTable`: switch to a **stacked card list under `sm`**, table at `sm+`. Keep sort/filter usable on touch (larger tap targets, pill row scroll/wrap).
   - Re-check header, stats grid (2-col on mobile is fine), workflow cards on a narrow viewport.
   - Test at 390×844 (iPhone 13 Pro logical px).
- Use the design skills here — they're installed. Good first move: `/impeccable init` to set up
  `PRODUCT.md`/`DESIGN.md` design context, then `ui-ux-pro-max` for palette/type and
  `emil-design-eng` for motion/polish.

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
- **Push + PR:** branch `phase-1-data-layer` is committed locally (2 commits) but **not yet pushed**.
  Remote `origin` = `akpersad/the90th-dashboard`. Push with `git push -u origin phase-1-data-layer`,
  then open the PR.

## Confirmed product decisions (from kickoff Q&A)
- **Auth:** cookie login page (not HTTP Basic).
- **PWA:** installable + standalone, **no** service-worker/offline caching.
- **Design skills:** lean set — impeccable + ui-ux-pro-max + emil-design-eng.
- **Design latitude:** elevate from the spec's dark+red base (not literal, not from-scratch).

## Open notes
- `npm audit` shows 2 moderate (PostCSS, dev-only transitive). "Fix" would downgrade Next to 9.x —
  ignored deliberately.
