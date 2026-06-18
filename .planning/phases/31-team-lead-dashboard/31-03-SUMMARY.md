---
phase: 31-team-lead-dashboard
plan: 03
subsystem: ui
tags: [nunjucks, dashboard, casework, team-lead, variant-a, stat-cards, govuk-table, moj-sub-navigation]

requires:
  - phase: 31-01
    provides: getDashboardData(req) emitting flaggedCount/autoCount/totalCount + perProcess{label,flaggedCount,drillDownHref} — the figures this page renders
  - phase: 31-02
    provides: casework-shell.njk, do-next-list.njk, workload-panel.njk — the shared includes this page wires in
provides:
  - app/views/v3/caseworking/casework/dashboard.njk (Variant A team-lead dashboard page — default landing route)
  - app/views/v3/caseworking/casework/includes/dashboard-headline-cards.njk (Variant A headline block: stat cards + per-process table)
affects: [31-04, 31-05]

tech-stack:
  added: []
  patterns:
    - Variant A page = casework-shell + variant toggle + headline include + shared do-next/workload includes (D-06)
    - Stat cards lead with what needs actioning, total denominator always visible (D-10)
    - Per-process govukTable rows via .push() with drill-down links into the filtered case list
    - casework-stat-card / casework-big-stat class names (SCSS lands in Plan 31-04) — not the v3-progress-card CoC analog names

key-files:
  created:
    - app/views/v3/caseworking/casework/dashboard.njk
    - app/views/v3/caseworking/casework/includes/dashboard-headline-cards.njk
  modified: []

key-decisions:
  - "Used the post-restructure /v3/caseworking/casework/... URL path for the variant toggle and the cards drill-downs (matching the live Wave 1 routes, the must_haves/key_links, and the casework-shell include) rather than the plan prose's pre-restructure /v3/casework/... path"
  - "Process-name labels rendered as bracketed placeholder tokens via a template-side lookup (CLAUDE.md placeholder rule) — the route's perProcess[token].label is real copy, but per the plan's Task 2 action the new user-facing process labels stay bracketed for the content designer; flaggedCount/drillDownHref still come from the route"

requirements-completed: [DASH-01, DASH-02, DASH-05]

duration: 4min
completed: 2026-06-18
---

# Phase 31 Plan 03: Variant A team-lead dashboard Summary

**The default-landing team-lead dashboard page (Variant A) — auto-vs-flagged numeric stat cards with the total denominator always visible, plus a per-process govukTable that drills into the filtered case list — wired above the shared do-next list and workload panel from Plan 31-02, with a Cards/Chart variant toggle (D-05/D-06/D-10).**

## Performance

- **Duration:** ~4 min
- **Started:** 2026-06-18
- **Completed:** 2026-06-18
- **Tasks:** 2
- **Files modified:** 2 (both created)

## Accomplishments

- `dashboard.njk` — the Variant A parent page at `GET /v3/caseworking/casework/dashboard`. Extends `layouts/v3.njk`, a `govukBackLink` to `/v3/caseworking/casework`, a `[Compliance year 2026]` caption + `[Casework overview]` H1 in `govuk-grid-column-full`. Below the H1: the `casework-shell` nav (Dashboard marked active via its `activeNav` contract), a second `moj-sub-navigation` variant toggle (`[Cards view]` hardcoded `aria-current="page"`, `[Chart view]` → `dashboard--charts`), then the headline-cards include, then the shared `do-next-list` and `workload-panel` includes (identical across both variants so they cannot drift — D-06).
- `dashboard-headline-cards.njk` — the Variant A headline block. Section 1 is two `casework-stat-card` panels in a `govuk-grid-row`: a red `[Needs actioning]` card showing `{{ flaggedCount }}` (11) with `casework-big-stat__denominator` `of {{ totalCount }}` (160) and a `[View all flagged cases]` link to `?split=flagged`; a green `[Auto-approved]` card showing `{{ autoCount }}` (149) `of 160` — keeping the cleared majority always in view (D-10). Section 2 is a per-process `govukTable` (caption + 3-column head) built with the `.push()` pattern over `['packaging','registration','approved-person','certificate']`, each row showing the bracketed process label, `perProcess[token].flaggedCount`, and a `[View flagged]` drill-down to `perProcess[token].drillDownHref`.

All new copy is bracketed placeholder tokens (`[Casework overview]`, `[Cards view]`, `[Needs actioning]`, `[By process]`, `[Packaging data]`, etc.). No `{% from %}` imports (macros are global in PK v13). `numComma` applied to every numeric output. Sentence-case headings. No invented prototype copy.

## How it was verified

Live server probe of `GET /v3/caseworking/casework/dashboard` (HTTP 200, no Nunjucks/template render error):
- Headline cards: flagged card `11`, auto card `149`, both denominators `of 160` — sourced live from the engine via `getDashboardData()`.
- Per-process table: 4 rows with the correct flagged counts — **packaging 6, registration 1, approved-person 2, certificate 2** — each with a working drill-down (`cases?process=packaging|registration|approved-person|certificate`), plus the `cases?split=flagged` link on the flagged card.
- Variant toggle: `aria-current="page"` is on the `[Cards view]` link (`/v3/caseworking/casework/dashboard`); `[Chart view]` links to `dashboard--charts`.
- Shared includes render below the headline: `[Do this next]` (5 rows) and `[Caseworker workload]` (3 rows); the three mock caseworker names appear 8 times across the workload + do-next assignee columns.
- Source assertions: both files contain the required class names / includes / `.push()` rows / no `{% from %}` / no array filters; files live under `app/views/v3/caseworking/casework/` (no old `app/views/v3/casework/` path).

(`dashboard--charts` returns 500 — expected: its view file `dashboard--charts.njk` is Plan 31-04's deliverable, not this plan's.)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Used the post-restructure `caseworking/casework/` URL path instead of the plan prose's pre-restructure `casework/` path**
- **Found during:** Task 1 (dashboard.njk variant toggle) and Task 2 (drill-down hrefs)
- **Issue:** The plan's Task 1/Task 2 `<action>` prose links to `/{{ version }}/casework/dashboard`, `/{{ version }}/casework/dashboard--charts`, and `/v3/caseworking/casework/cases?process=` is given only in the `key_links`. The repo restructure moved the module so the Wave 1 routes register at `/caseworking/casework/{dashboard,dashboard--charts,cases}` and the `casework-shell.njk` include (Plan 31-02) already links there. Using the prose path would break the toggle and produce a path mismatch with the shell.
- **Fix:** Variant toggle and the flagged-card link use `/{{ version }}/caseworking/casework/{dashboard,dashboard--charts,cases?split=flagged}`; the per-process drill-downs use the route-built `perProcess[token].drillDownHref` (which already is `/v3/caseworking/casework/cases?process=<token>`).
- **Files modified:** dashboard.njk, dashboard-headline-cards.njk
- **Verification:** Rendered hrefs match the live registered routes and the plan's own `key_links` patterns (`casework/dashboard`, `casework/cases\?process`).
- **Committed in:** `dfc9d61` (Task 1), `b512d4a` (Task 2)
- **Consistency:** This is the same path reconciliation Plan 31-02 made for the shared includes, and the critical-context note in this plan's brief explicitly re-targeted it to the `caseworking/casework/` path.

**2. [Rule 3 - Non-blocking] Process labels rendered as bracketed placeholders via a template-side lookup rather than the route's `perProcess[token].label`**
- **Found during:** Task 2
- **Issue:** `getDashboardData()` already supplies a real human label per process (`perProcess[token].label`, e.g. "Packaging data"). The plan's Task 2 `<action>` instead specifies a bracketed-placeholder lookup (`packaging → '[Packaging data]'`, etc.).
- **Fix:** Followed the plan — a `processLabels` map of bracketed tokens in the template; `flaggedCount` and `drillDownHref` still come from the route's `perProcess`. This honours CLAUDE.md's placeholder-copy rule for new user-facing labels that have no finalised source.
- **Files modified:** dashboard-headline-cards.njk
- **Committed in:** `b512d4a`

**Total deviations:** 2 auto-fixed (1 blocking path reconciliation, 1 non-blocking placeholder-copy choice following the plan). No scope creep — every must_have and key_link is satisfied.

## Task Commits

1. **Task 1: dashboard.njk (Variant A page scaffold)** — `dfc9d61` (feat)
2. **Task 2: dashboard-headline-cards.njk (headline block)** — `b512d4a` (feat)

**Plan metadata:** committed with this SUMMARY (docs)

## Known Stubs

- The `casework-stat-card` / `casework-big-stat` class names have no SCSS yet — those rules are Plan 31-04's deliverable (`_casework.scss`). The page renders correctly today (unstyled cards); the classes are intentional forward references the plan's `<interfaces>` call out. Not a blocking stub.
- All copy is intentionally bracketed-placeholder per CLAUDE.md (the content designer fills these later). Not a stub that blocks the plan's goal — the dashboard renders the correct figures and drill-downs.

## Self-Check: PASSED

- FOUND: app/views/v3/caseworking/casework/dashboard.njk
- FOUND: app/views/v3/caseworking/casework/includes/dashboard-headline-cards.njk
- FOUND commit: dfc9d61 (Task 1)
- FOUND commit: b512d4a (Task 2)
- OK: GET /v3/caseworking/casework/dashboard renders HTTP 200, no Nunjucks error
- OK: no files created under the old app/views/v3/casework/ path

---
*Phase: 31-team-lead-dashboard*
*Completed: 2026-06-18*
