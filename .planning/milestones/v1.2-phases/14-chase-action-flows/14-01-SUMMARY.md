---
phase: 14-chase-action-flows
plan: 01
subsystem: ui
tags: [chase, prn, obligations, moj-timeline, session, undo]

# Dependency graph
requires:
  - phase: 13-org-obligations
    provides: PRN obligations org page section with material table
  - phase: 12-pipeline-dashboard
    provides: PRN dashboard tables with RAG status display
provides:
  - Single chase action flow from dashboard and org page
  - Chase history page with MoJ timeline component
  - Chase status tags and filter tabs on dashboard
  - Undo chase capability
affects: [14-chase-action-flows plan 02 bulk chase]

# Tech tracking
tech-stack:
  added: []
  patterns: [chase record session storage keyed by orgId, undo pattern with session flag]

key-files:
  created:
    - app/views/v2/chase/chase.njk
    - app/views/v2/chase/chase-history.njk
  modified:
    - app/routes/v2/dashboard.js
    - app/views/v2/dashboard.njk
    - app/views/v2/organisation.njk

key-decisions:
  - "Chase records stored in session as v2-chase-history object keyed by orgId with array of records"
  - "Undo pattern supports both single chase (orgId) and bulk (orgIds array) for Plan 02 compatibility"
  - "Filter tabs use query parameter chase-filter rather than govukTabs to avoid panel duplication"

patterns-established:
  - "Chase session keys: v2-chase-history (records), v2-chase-undo (undo data), v2-chase-banner (one-time display)"
  - "Chase form redirects back to origin page (dashboard or org) based on from parameter"

requirements-completed: [PRN-TASK-01]

# Metrics
duration: 3min
completed: 2026-03-16
---

# Phase 14 Plan 01: Chase Action Flows Summary

**Single chase flow with form page, dashboard status tags, filter tabs, org page notification banner, undo support, and MoJ timeline chase history**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-16T17:14:52Z
- **Completed:** 2026-03-16T17:18:08Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- End-to-end chase flow from dashboard and org page with material breakdown, reason select, and message textarea
- Purple "Chased" tag alongside RAG tags on both caseworker and team lead dashboard tables
- Filter tabs (All/Not chased/Chased) on dashboard PRN sections for both roles
- Chase notification banner on org page obligations section with history link
- Undo capability that removes last chase record and clears visual indicators
- Chase history page using MoJ timeline component

## Task Commits

Each task was committed atomically:

1. **Task 1: Chase route handlers and chase form page** - `0c58e51` (feat)
2. **Task 2: Chase status display on dashboard and org page** - `bdc0c89` (feat)

## Files Created/Modified
- `app/views/v2/chase/chase.njk` - Chase form page with material breakdown table, reason select, message textarea
- `app/views/v2/chase/chase-history.njk` - Chase history page with MoJ timeline component
- `app/routes/v2/dashboard.js` - Chase GET/POST/undo/history route handlers, chase enrichment on dashboard and org routes
- `app/views/v2/dashboard.njk` - Chased tag, chase links, filter tabs, success banner on both caseworker and team lead PRN sections
- `app/views/v2/organisation.njk` - Chase notification banner, chase history link, Chase/Chase again button on obligations section

## Decisions Made
- Chase records stored in session as `v2-chase-history` object keyed by orgId, each value an array of chase records with date, user, reason, message
- Undo pattern supports both single chase (`orgId`) and bulk (`orgIds` array) for forward compatibility with Plan 02
- Filter tabs use `govuk-tabs__list` CSS classes with query parameter rather than full `govukTabs` macro to avoid panel duplication
- Chase form auto-stores `from` parameter to redirect back to the correct origin page after submission

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Single chase flow complete and ready for bulk chase in Plan 02
- Session keys and undo pattern designed to support multi-org bulk operations

## Self-Check: PASSED

All 5 created/modified files verified on disk. Both task commits (0c58e51, bdc0c89) verified in git log.

---
*Phase: 14-chase-action-flows*
*Completed: 2026-03-16*
