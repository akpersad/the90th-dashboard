# Product

## Register

product

## Users

A single user: the owner of **The 90th** YouTube Shorts channel (@Watch90th), checking on
their automation pipeline and channel growth. Primary context is **glanceable, on an
iPhone 13 Pro**, as an installed PWA — opened a few times a day to answer "is everything
still running, and are we growing?" Desktop is a secondary, occasional context. The dashboard
is read-only; there are no destructive actions and no multi-user concerns.

## Product Purpose

Surface three things at a glance, each fetched live server-side:

1. **Channel stats** — subscribers (toward the 1,000 monetization threshold), total views,
   videos published, average views per Short.
2. **Upload log** — the full history of automated uploads from a Google Sheet.
3. **Workflow health** — the latest execution status of the published n8n automation workflows
   (auto-discovered; unpublished/paused ones are hidden), so a silent failure is caught quickly.

Success is the owner trusting the dashboard enough to *not* log into n8n / YouTube Studio
to check — one glance answers the question.

## Brand Personality

Quiet operator's console, not a marketing page. Three words: **focused, trustworthy, alive.**
It should feel like a piece of equipment that's switched on — dark, calm, with a single red
signal color that means "this matters" (the brand red, and error/attention states). Status is
communicated instantly and honestly; a failure should read as a failure without alarm-fatigue
theatrics.

## Anti-references

- **Generic SaaS-analytics dashboards** — gradient hero metrics, rainbow chart palettes,
  card-grid sameness, celebratory confetti. This is an instrument, not a growth-hacking deck.
- **Over-animated "delightful" product tours** — the owner is glancing, not being onboarded.
- **Light-mode spreadsheet energy** — this lives on a phone in a pocket; it's dark-first.

## Design Principles

1. **Glanceable truth.** The three answers (growing? running? what shipped?) are legible in
   under two seconds. Status is never ambiguous.
2. **Red means signal, never decoration.** The accent is reserved for the brand wordmark,
   primary actions, and attention/error states. Everything else is neutral.
3. **Honest states.** Loading, empty, stale-but-refreshing, and hard-error are visually
   distinct. We never show a spinner where stale data would do, or hide a failure.
4. **Thumb-first.** Tap targets, sort/filter controls, and layout are designed for a phone
   held one-handed; the desktop table is the progressive enhancement, not the baseline.
5. **Calm motion.** Motion conveys state changes only (refreshing, entering data), is fast
   (≤250ms), and fully degrades under `prefers-reduced-motion`.

## Accessibility & Inclusion

- Target **WCAG 2.1 AA**: body text ≥4.5:1, large text/UI ≥3:1 against the dark surfaces.
- Status is never conveyed by color alone — every status dot is paired with a text label
  (covers color blindness).
- Full keyboard operability with a visible focus ring; logical focus order.
- `prefers-reduced-motion` honored globally (already scaffolded in `globals.css`).
- Respect iOS safe areas; dynamic type / text-size-adjust not fought.
