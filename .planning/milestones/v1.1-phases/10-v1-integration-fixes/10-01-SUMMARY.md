---
phase: 10-v1-integration-fixes
plan: 01
subsystem: routes
tags: [allocation, rbac, session, express]

# Dependency graph
requires:
  - phase: 06-task-allocation
    provides: initSeedAllocations function and allocation session model
  - phase: 05-rbac
    provides: attachCurrentUser middleware setting res.locals.currentUser
provides:
  - Caseworker workqueue pre-populated on fresh session via initSeedAllocations
  - actionedBy field reflects logged-in user's userName in actioned submissions
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified:
    - app/routes/v2/dashboard.js
    - app/routes/v2/actions.js

key-decisions:
  - "Keep 'Caseworker' fallback in actionedBy for safety when currentUser is undefined"

patterns-established: []

requirements-completed: [ALLOC-01, TASK-02]

# Metrics
duration: 2min
completed: 2026-02-27
---

# Phase 10 Plan 01: Route Integration Fixes Summary

**Fresh caseworker sessions now pre-populate workqueue via initSeedAllocations, and actionedBy reflects the logged-in user from res.locals.currentUser**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-27T19:55:49Z
- **Completed:** 2026-02-27T19:57:49Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Fresh caseworker sessions call initSeedAllocations with team-filtered pending tasks and team caseworker members, so the workqueue is pre-populated on first visit
- setActionFlags now accepts currentUser as a parameter instead of reading from broken session key, so actionedBy reflects the actual logged-in user's name
- All three POST handlers (approve, reject, query) pass res.locals.currentUser to setActionFlags

## Task Commits

Each task was committed atomically:

1. **Task 1: Call initSeedAllocations on fresh caseworker session** - `922fa33` (fix)
2. **Task 2: Pass currentUser to setActionFlags for correct actionedBy** - `94e48ba` (fix)

## Files Created/Modified
- `app/routes/v2/dashboard.js` - Added initSeedAllocations import and call on fresh caseworker session
- `app/routes/v2/actions.js` - Added currentUser parameter to setActionFlags, updated all three call sites

## Decisions Made
- Kept 'Caseworker' as fallback value in actionedBy when currentUser is undefined, for safety in edge cases

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

Pre-existing test failures in case-management.test.js (7-8 failures related to approved-person task extraction) are unrelated to this plan's changes. All allocation tests pass. Out of scope per deviation rules.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Both route-level integration bugs from the v1.0 milestone audit are fixed
- Ready for any remaining plans in phase 10

---
*Phase: 10-v1-integration-fixes*
*Completed: 2026-02-27*
