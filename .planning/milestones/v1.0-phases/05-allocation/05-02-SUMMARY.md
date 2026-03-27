---
phase: 05-allocation
plan: 02
subsystem: ui
tags: [allocation, auto-distribute, management-view, workload, session-state]

# Dependency graph
requires:
  - phase: 05-01
    provides: Session-persisted allocation model with v2-allocations map and autoDistribute function
  - phase: 06-rbac
    provides: Team-based filtering, user context middleware, role guard
provides:
  - Real allocation counts in team lead management view (replacing simulated)
  - Individual allocation with member workload display in radio labels
  - Auto-distribute with preview/confirm flow using lowest-workload-first
  - Configurable max allocation cap per team member
  - Distribution review page with per-person expandable task tables
affects: [05-allocation]

# Tech tracking
tech-stack:
  added: []
  patterns: [real allocation reads replacing simulation, auto-distribute preview/confirm flow, composite key filtering in management routes]

key-files:
  created:
    - app/views/v2/management/distribute-review.njk
  modified:
    - app/routes/v2/management.js
    - app/views/v2/management/overview.njk
    - app/views/v2/management/allocation.njk

key-decisions:
  - "Removed simulateAllocation entirely; management view reads real v2-allocations session map"
  - "Allocation radio values use member ID (not name) for reliable composite key persistence"
  - "Auto-distribute stores proposed allocations in v2-proposed-allocations session key until confirmed"
  - "Reassign from distribute-review carries returnTo param for context-aware redirect back"
  - "Cap configuration uses govukDetails progressive disclosure to avoid cluttering main view"

patterns-established:
  - "Proposed allocation pattern: v2-proposed-allocations session key holds uncommitted distribution"
  - "returnTo param pattern: allocation page redirects back to originating page after POST"

requirements-completed: [ALLOC-03, ALLOC-04]

# Metrics
duration: 5min
completed: 2026-02-26
---

# Phase 05 Plan 02: Team Lead Management View with Real Allocation and Auto-Distribute Summary

**Real session-based allocation in management view with auto-distribute preview/confirm flow, individual allocation showing workload counts, and configurable max cap**

## Performance

- **Duration:** 5 min
- **Started:** 2026-02-26T14:04:28Z
- **Completed:** 2026-02-26T14:09:23Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- Replaced simulateAllocation with real v2-allocations session reads across management view
- Individual allocation persists to session with composite keys and shows member name + task count in radio labels
- Auto-distribute flow: POST computes proposed, GET shows preview grouped by person, POST confirm merges into real allocations
- Max allocation cap configurable via management view with progressive disclosure
- Fixed actioned refs filtering to use composite key (matching dashboard.js pattern)

## Task Commits

Each task was committed atomically:

1. **Task 1: Replace simulated allocation with real allocation in management view** - `f4c5ca3` (feat)
2. **Task 2: Add auto-distribute preview/confirm flow** - `9f0c908` (feat)

## Files Created/Modified
- `app/routes/v2/management.js` - Removed simulateAllocation, rewrote management GET to use real allocations, added distribute/confirm/cancel routes, cap configuration route
- `app/views/v2/management/overview.njk` - Notification banners (proposed, success, distribute), distribute button, cap configuration UI
- `app/views/v2/management/allocation.njk` - Radio labels show member ID + task count, hidden inputs for taskType/personId/returnTo
- `app/views/v2/management/distribute-review.njk` - New page with per-person expandable tables, confirm/cancel actions, remaining unallocated count

## Decisions Made
- Removed simulateAllocation entirely; management view reads real v2-allocations session map for consistency with caseworker dashboard
- Allocation radio values use member ID (not name) for reliable composite key persistence in session
- Auto-distribute stores proposed allocations in separate session key until team lead confirms
- Reassign links from distribute-review carry returnTo=distribute-review for context-aware redirect back
- Cap configuration uses govukDetails progressive disclosure to avoid cluttering the main management view
- Fixed actioned refs filtering to use composite allocationKey (was using bare refNumber, inconsistent with dashboard.js)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed actioned refs filtering inconsistency in management.js**
- **Found during:** Task 1 (Replace simulated allocation)
- **Issue:** management.js used `t.refNumber` for actioned refs filtering, but dashboard.js and actions.js use composite key format (ref:type:personId)
- **Fix:** Changed to use `allocationKey(t)` for consistent filtering across management and dashboard routes
- **Files modified:** app/routes/v2/management.js
- **Verification:** Pattern now matches dashboard.js filtering approach
- **Committed in:** f4c5ca3 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Bug fix necessary for correct actioned task filtering. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Management view fully functional with real allocations and auto-distribute
- Ready for Plan 05-03 (if exists) or phase completion
- All 25 allocation unit tests continue to pass

---
*Phase: 05-allocation*
*Completed: 2026-02-26*
