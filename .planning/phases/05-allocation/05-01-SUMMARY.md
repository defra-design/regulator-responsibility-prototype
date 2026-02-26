---
phase: 05-allocation
plan: 01
subsystem: ui
tags: [allocation, workqueue, session-state, self-assign, unassign]

# Dependency graph
requires:
  - phase: 05-00
    provides: Unit test scaffold for allocation utility module
  - phase: 06-rbac
    provides: Team-based filtering, user context middleware, role guard
provides:
  - Session-persisted allocation model with v2-allocations map
  - Caseworker personal workqueue (My tasks / Unallocated tasks)
  - Self-assign and unassign flows with session persistence
  - Allocation cleanup on task action (prevents stale counts)
affects: [05-allocation]

# Tech tracking
tech-stack:
  added: []
  patterns: [session-persisted allocation map, round-robin seed allocation, context-aware redirect]

key-files:
  created:
    - app/lib/allocation.js
    - app/views/v2/unassign.njk
  modified:
    - app/lib/rbac.js
    - app/data/team-config.json
    - app/routes/v2/dashboard.js
    - app/views/v2/dashboard.njk
    - app/routes/v2/actions.js
    - app/views/v2/organisation.njk

key-decisions:
  - "Round-robin seed allocation assigns tasks by index modulo member count for deterministic demo"
  - "initSeedAllocations only runs when v2-allocations is undefined (not empty object) to preserve user actions"
  - "Unassign redirect checks remaining org tasks for context-aware return (org view vs dashboard)"
  - "Allocation cleanup in setActionFlags prevents stale allocation counts after task actions"

patterns-established:
  - "Allocation map pattern: v2-allocations session key maps composite task keys to member IDs"
  - "Self-assign form pattern: hidden input with task-key, POST to /v2/self-assign"
  - "Context-aware redirect: count remaining allocated tasks for org to determine return destination"

requirements-completed: [ALLOC-01, ALLOC-02]

# Metrics
duration: 6min
completed: 2026-02-26
---

# Phase 05 Plan 01: Allocation Model and Caseworker Workqueue Summary

**Session-persisted allocation utility with personal workqueue dashboard split into My tasks and Unallocated tasks, plus self-assign and unassign flows with context-aware returns**

## Performance

- **Duration:** 6 min
- **Started:** 2026-02-26T13:56:06Z
- **Completed:** 2026-02-26T14:02:07Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments
- Created allocation.js with 8 utility functions (all 25 tests pass)
- Transformed caseworker dashboard into personal workqueue with My tasks and Unallocated tasks sections
- Added self-assign flow with cap enforcement and success banner
- Added unassign flow with reason page and context-aware return logic
- Allocation cleanup on task action prevents stale counts

## Task Commits

Each task was committed atomically:

1. **Task 1: Create allocation utility and wire into caseworker dashboard** - `77b8fbe` (feat)
2. **Task 2: Add caseworker unassign flow with context-aware return** - `b0191d7` (feat)

## Files Created/Modified
- `app/lib/allocation.js` - Allocation utility with allocationKey, getAllocation, setAllocation, removeAllocation, getMemberWorkload, initSeedAllocations, autoDistribute
- `app/views/v2/unassign.njk` - Unassign reason page with task context and textarea
- `app/lib/rbac.js` - Extended attachCurrentUser to set memberId from team-config
- `app/data/team-config.json` - Added defaultMaxAllocation field
- `app/routes/v2/dashboard.js` - Allocation split, self-assign, unassign routes, banner handling
- `app/views/v2/dashboard.njk` - Two-section caseworker layout with personal stat cards
- `app/routes/v2/actions.js` - Added removeAllocation call in setActionFlags
- `app/views/v2/organisation.njk` - Unassign button on allocated tasks, unassign banner

## Decisions Made
- Round-robin seed allocation assigns tasks by index modulo member count for deterministic demo experience
- initSeedAllocations only runs when v2-allocations is undefined (not empty object) to preserve user actions after initial seed
- Unassign redirect checks remaining org tasks for context-aware return (org view if remaining, dashboard if none)
- Allocation cleanup in setActionFlags prevents stale allocation counts after task actions (Pitfall 3 from research)
- memberId resolved from first member of role in team-config (consistent with userName resolution)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Allocation model ready for Plan 05-02 (team lead management view with individual allocation and auto-distribute)
- autoDistribute function already implemented and tested, ready for management view integration

---
*Phase: 05-allocation*
*Completed: 2026-02-26*
