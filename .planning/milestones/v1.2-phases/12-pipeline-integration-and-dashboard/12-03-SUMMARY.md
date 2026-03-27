---
phase: 12-pipeline-integration-and-dashboard
plan: 03
subsystem: ui
tags: [prn, allocation, assignment, auto-distribute, govuk-prototype]

# Dependency graph
requires:
  - phase: 12-pipeline-integration-and-dashboard (plan 02)
    provides: PRN obligations section in dashboard with RAG table for team lead and caseworker views
provides:
  - Team lead per-org PRN assignment via dropdown
  - Bulk auto-distribute of red RAG orgs across caseworkers
  - Success notification banners for assignment actions
affects: [13-org-obligations, 14-chase-actions]

# Tech tracking
tech-stack:
  added: []
  patterns: [inline-form-per-table-row, auto-distribute-red-only, prn-synthetic-task-keys]

key-files:
  created: []
  modified:
    - app/routes/v2/dashboard.js
    - app/views/v2/dashboard.njk

key-decisions:
  - "Auto-distribute filters to team-scoped red orgs only (not all orgs) for correctness"
  - "Assign dropdown uses raw select+form inside table cells (not govukSelect macro) for inline layout"

patterns-established:
  - "PRN task keys use format refNumber:prn-evidence for allocation compatibility"
  - "Auto-distribute uses cap of 999 (effectively uncapped) for PRN bulk assignment"

requirements-completed: [PRN-INT-03, PRN-INT-04]

# Metrics
duration: 2min
completed: 2026-03-16
---

# Phase 12 Plan 03: PRN Assignment Controls Summary

**Team lead PRN assignment with per-org dropdown and bulk auto-distribute for red RAG organisations using existing allocation system**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-16T14:01:16Z
- **Completed:** 2026-03-16T14:04:00Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Team lead can assign individual PRN chase orgs to caseworkers via dropdown in each table row
- Team lead can bulk auto-distribute all red RAG orgs across caseworkers with one action
- Success notification banners confirm assignment actions
- Caseworker PRN view has no assignment controls (team lead only)

## Task Commits

Each task was committed atomically:

1. **Task 1: Add PRN assign and auto-distribute POST routes** - `d140f82` (feat)
2. **Task 2: Add assign dropdown and auto-distribute button to team lead PRN section** - `2f11c16` (feat)

## Files Created/Modified
- `app/routes/v2/dashboard.js` - POST /v2/prn-assign (single org), POST /v2/prn-auto-distribute (bulk red), banner flags, team members for template
- `app/views/v2/dashboard.njk` - Assign dropdown in team lead PRN table rows, auto-distribute button above table, success banners

## Decisions Made
- Auto-distribute filters to team-scoped red orgs only (CS team lead only sees CS orgs, DP team lead only sees DP orgs) for correctness
- Used raw `<select>` with `govuk-select` class inside table cells rather than govukSelect macro, as the form sits inline within table rows
- PRN task keys follow the synthetic format `PRN-YYYY-orgId:prn-evidence` for allocation system compatibility

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Added team filtering to auto-distribute route**
- **Found during:** Task 1
- **Issue:** Plan called `getOrgObligationsList` without filtering for the team lead's team, which would let a CS team lead distribute DP orgs
- **Fix:** Added `filterPrnOrgsForTeam` call before filtering to red orgs in the auto-distribute route
- **Files modified:** app/routes/v2/dashboard.js
- **Verification:** Route handler now scopes to current team before distributing

---

**Total deviations:** 1 auto-fixed (1 missing critical)
**Impact on plan:** Essential for correctness -- team leads should only distribute orgs within their team scope.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- PRN assignment controls complete, ready for Phase 13 (org-level obligation detail views)
- Chase action workflows (Phase 14) can build on the assigned PRN tasks

---
*Phase: 12-pipeline-integration-and-dashboard*
*Completed: 2026-03-16*
