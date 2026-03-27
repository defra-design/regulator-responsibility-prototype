---
phase: 14-chase-action-flows
plan: 02
subsystem: ui
tags: [chase, prn, bulk-action, session, undo]

# Dependency graph
requires:
  - phase: 14-chase-action-flows plan 01
    provides: Single chase flow, session keys, undo handler with bulk support
  - phase: 12-pipeline-dashboard
    provides: PRN dashboard tables with RAG status display
provides:
  - Bulk chase selection UI on team lead dashboard with checkboxes and select-all
  - Chase all red shortcut for un-chased red orgs
  - Bulk review page showing selected orgs before chase
  - Bulk chase form with shared reason/message
  - Batch chase processing with undo support
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns: [bulk selection via form checkboxes with string normalisation, chase-all-red auto-filter pattern]

key-files:
  created:
    - app/views/v2/chase/bulk-review.njk
    - app/views/v2/chase/bulk-chase.njk
  modified:
    - app/routes/v2/dashboard.js
    - app/views/v2/dashboard.njk

key-decisions:
  - "Bulk chase form uses same reason/message options as single chase for consistency"
  - "Chase all red filters to un-chased red orgs only, redirects with no action if all already chased"
  - "Select-all checkbox uses vanilla JS event listener on change event"

patterns-established:
  - "Bulk selection pattern: checkboxes in table -> POST stores IDs in session -> review page -> form -> batch POST"
  - "String normalisation: single checkbox value arrives as string, always normalised to array"

requirements-completed: [PRN-TASK-02]

# Metrics
duration: 3min
completed: 2026-03-16
---

# Phase 14 Plan 02: Bulk Chase Action Flow Summary

**Bulk chase selection UI with checkboxes, Chase all red shortcut, review page, batch processing, and undo support for team lead PRN dashboard**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-16T17:20:27Z
- **Completed:** 2026-03-16T17:24:00Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- Checkbox column with select-all toggle on team lead PRN table (caseworker table unchanged)
- "Chase selected" form submit and "Chase all red" link below team lead table
- Bulk review page listing selected orgs with RAG status and obligation percentages
- Bulk chase form with shared reason/message sent to all selected orgs
- Batch POST handler creating chase records for all selected orgs with undo support
- Chase all red auto-selects un-chased red orgs only, no-ops if all already chased

## Task Commits

Each task was committed atomically:

1. **Task 1: Bulk selection UI on team lead dashboard** - `cda1a4f` (feat)
2. **Task 2: Bulk review page, bulk chase form, and batch processing** - `1611fde` (feat)

## Files Created/Modified
- `app/views/v2/chase/bulk-review.njk` - Review page listing selected orgs with RAG status before proceeding to chase
- `app/views/v2/chase/bulk-chase.njk` - Bulk chase form with reason select and message textarea
- `app/routes/v2/dashboard.js` - POST /chase-bulk-select, GET /chase-all-red, GET /chase/bulk-review, GET /chase/bulk-chase, POST /chase-bulk handlers
- `app/views/v2/dashboard.njk` - Checkbox column, select-all, Chase selected button, Chase all red link, select-all JS

## Decisions Made
- Bulk chase form reuses same reason options as single chase for consistency
- Chase all red filters to un-chased red orgs only and redirects with no action if all already chased
- Select-all checkbox uses inline vanilla JS at bottom of content block
- String normalisation applied to all handlers reading v2-chase-pending (single checkbox = string, not array)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Full chase action flow complete (single + bulk)
- Phase 14 fully delivered

## Self-Check: PASSED

All 4 created/modified files verified on disk. Both task commits (cda1a4f, 1611fde) verified in git log.

---
*Phase: 14-chase-action-flows*
*Completed: 2026-03-16*
