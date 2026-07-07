---
phase: 33-cross-process-caseworker-work-queue
plan: 03
subsystem: ui
tags: [nunjucks, moj-sortable-table, govuk-frontend, casework-queue]

# Dependency graph
requires:
  - phase: 33-02
    provides: getQueueData builder + queue route + mark-actioned stub (the plain data object this template renders)
  - phase: 33-01
    provides: casework-queue lib (taskLabelFor / reviewSectionFor / buildQueue) feeding the row shape
provides:
  - Caseworker work-queue page (caseworker.njk) — raw MoJ sortable table with the seven UI-SPEC columns
  - Empty (.app-empty-state) and just-actioned (govukNotificationBanner) states
  - ?process= filter inset with clear-filter link and 25-row slice cap
affects: [phase-34-auto-approval, phase-35-wiring]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Raw <table data-module=\"moj-sortable-table\"> (not govukTable) so cells carry aria-sort / data-sort-value"
    - "Severity as the single colour-coded anchor column with 1/0/-1 data-sort-value ordering"

key-files:
  created: []
  modified:
    - app/views/v3/caseworking/casework/caseworker.njk

key-decisions:
  - "Omitted the beforeContent back link and the team-lead dashboard/cases nav — the caseworker queue is its own minimal-header entry point (RESEARCH Open Question 1)"
  - "Rendered the sortable table as raw markup rather than the govukTable macro so every link/tag cell can carry data-sort-value and each <th> its aria-sort"
  - "Severity header defaults to aria-sort=\"descending\" to mirror the server's severity-first order"

patterns-established:
  - "Read-only cross-process queue: no form, no batch multi-select, no error surface — deep-link Open + Review per row"

requirements-completed: [QUEUE-02, QUEUE-04, QUEUE-05, QUEUE-06]

# Metrics
duration: 6min
completed: 2026-07-07
---

# Phase 33 Plan 03: Caseworker work-queue page Summary

**Replaced the caseworker.njk stub with a raw MoJ sortable work-queue table (Producer / Process / Task type / Severity / Assigned to / Open / Review), severity-anchored, with ?process= filter, empty and just-actioned states — all copy bracketed.**

## Performance

- **Duration:** ~6 min
- **Completed:** 2026-07-07
- **Tasks:** 2
- **Files modified:** 1 (production) + 3 tracking

## Accomplishments
- Built the minimal caseworker header (caption + H1), just-actioned `govukNotificationBanner`, `?process=` filter inset with clear-filter link, 25-row slice cap + count hint, and the `.app-empty-state` grey empty branch — dropping the batch-assign form, multi-select, checkbox column and error summary carried in the `cases.njk` analog.
- Rendered the queue as a single raw `moj-sortable-table` with the seven UI-SPEC columns; every sortable cell carries `data-sort-value` (severity `1`/`0`/`-1`), Severity is the only colour-coded column with a `[Auto-approved]` green fallback tag, and both Open and Review links carry an org-named `govuk-visually-hidden` suffix.
- Verified live: `/v3/caseworking/casework/queue` renders HTTP 200 with 8 rows, Open + Review deep links, 35 sort-value cells, the severity `aria-sort="descending"` header, and a working `?process=` filter — no Nunjucks template error.

## Task Commits

1. **Task 1: Page shell — header, flash banner, filter inset, slice cap, empty state** - `62e71ce` (feat)
2. **Task 2: Raw MoJ sortable queue table with deep-link cells** - `5e9c83e` (feat)

## Files Created/Modified
- `app/views/v3/caseworking/casework/caseworker.njk` - The caseworker work-queue page: minimal header, flash banner, filter inset, 25-row cap, sortable table with Open/Review deep links, empty state.

## Decisions Made
- No back link and no team-lead nav on the caseworker queue — its own minimal caption + H1 entry point (RESEARCH Open Question 1 recommended default).
- Raw sortable table over the `govukTable` macro (macro can't carry `aria-sort`/`data-sort-value`).
- Severity header defaults to `aria-sort="descending"` to reflect the server's severity-first order.

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
- Two acceptance-grep failures were self-inflicted: explanatory comments contained the forbidden tokens `casework-shell` (Task 1) and `moj-multi-select` (Task 2). Reworded both comments to avoid the tokens; no behavioural change. Resolved within the same task before commit.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- The caseworker queue is fully rendered and reads exactly the `getQueueData` locals; ready for Phase 34 (auto-approval) and Phase 35 (real deep-link round-trip replacing the `mark-actioned` stub).
- No blockers.

## Self-Check: PASSED

- `app/views/v3/caseworking/casework/caseworker.njk` — FOUND
- Commit `62e71ce` — FOUND
- Commit `5e9c83e` — FOUND

---
*Phase: 33-cross-process-caseworker-work-queue*
*Completed: 2026-07-07*
