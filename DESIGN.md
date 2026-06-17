# Design

Visual system for **The 90th — Dashboard**. Dark-first, red-signal, mobile-first product UI.
Tailwind v4 (CSS `@theme` in `app/globals.css`; no JS config). System font stack, no web fonts.

## Theme

Dark, single-theme (no light mode). `color-scheme: dark`. The surface is a near-black field;
content sits on slightly raised gray panels. One red accent carries brand + signal. The mood is
a powered-on instrument panel, calm until something needs attention.

## Color

OKLCH/hex values map to Tailwind's default palette (used directly as utilities).

| Role | Token / utility | Value |
|---|---|---|
| Page background | `bg-gray-950` | `#030712` |
| Raised surface (cards, table) | `bg-gray-900` | `#111827` |
| Header strip / inset | `bg-gray-800` | `#1f2937` |
| Hairline border | `border-gray-800` | `#1f2937` |
| Primary text | `text-white` | `#ffffff` |
| Secondary text | `text-gray-400` | `#9ca3af` |
| Tertiary / meta text | `text-gray-500` | `#6b7280` |
| **Brand / signal accent** | `--color-brand` / `text-red-500` | `#ef4444` |
| Accent pressed | `--color-brand-strong` | `#dc2626` |

**Status semantics** (always paired with a text label, never color-only):

| Status | Border | Dot | Label text |
|---|---|---|---|
| success | `border-green-800` | `bg-green-500` | `text-green-400` |
| error | `border-red-700` | `bg-red-500` | `text-red-400` |
| running | `border-yellow-700` | `bg-yellow-500 animate-pulse` | `text-yellow-400` |
| unknown | `border-gray-800` | `bg-gray-600` | `text-gray-500` |

Path pills: Path 1 `bg-blue-900 text-blue-300`, Path 2 `bg-purple-900 text-purple-300`.

## Typography

- **Family:** native system stack (`--font-sans`: `ui-sans-serif, system-ui, -apple-system, …`).
  One family, multiple weights — no display/body pairing (product register).
- **Scale (fixed rem, not fluid):** stat values `text-3xl font-bold`; H1 wordmark
  `text-2xl font-bold tracking-wide`; body/labels `text-sm`; meta `text-xs`.
- **Eyebrow labels:** `text-xs uppercase tracking-widest text-gray-400` for stat/section labels.
- **Numerics:** `.tabular-nums` on all changing figures so refreshes don't jitter layout.

## Components

- **Cards:** `rounded-xl border bg-gray-900 p-4/p-5`. Status cards color their border by state.
- **Stat cards:** label (eyebrow) → value (`text-3xl`) → sub-label (`text-gray-500 text-xs`).
- **Filter pills:** `rounded-full`; active `bg-red-500 text-white`, inactive
  `bg-gray-800 text-gray-400 hover:bg-gray-700`. Min 44px tap target on mobile.
- **Buttons:** outlined neutral (`border-gray-700`, hover `border-gray-500`/`text-white`);
  primary is solid red. Every interactive element has hover + `:focus-visible` + disabled.
- **Upload list:** stacked cards under `sm`, full table at `sm+` (`overflow-x-auto`).
- **Skeletons** for loading (pulsing `bg-gray-800`), not spinners in content.

## Layout

- Container: `max-w-7xl mx-auto`, padded `px-4 py-6` (`sm:px-6 sm:py-8`), with iOS safe-area
  insets applied via `env(safe-area-inset-*)`.
- Vertical rhythm: `flex flex-col gap-6` between major sections.
- Grids: workflow `grid-cols-1 md:grid-cols-3`; stats `grid-cols-2 md:grid-cols-4`.
- Responsive behavior is **structural** (card↔table swap, grid reflow), not fluid type.

## Motion

- Transitions 150–250ms, `transition-colors` on interactive states; `animate-spin` on the
  refresh icon while fetching; `animate-pulse` on skeletons and the running-status dot.
- Motion conveys state only (refreshing, entering rows). No page-load choreography.
- `@media (prefers-reduced-motion: reduce)` collapses all animation/transition durations to
  ~0 globally (in `globals.css`).

## Focus & a11y

- Global `:focus-visible` ring: `2px solid var(--color-brand)`, `2px` offset.
- Status conveyed by label text + dot, never color alone.
- Live regions announce refresh/error updates politely.
