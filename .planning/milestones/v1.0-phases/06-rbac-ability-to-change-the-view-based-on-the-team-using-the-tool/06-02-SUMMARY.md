---
phase: 06-rbac-ability-to-change-the-view-based-on-the-team-using-the-tool
plan: 02
subsystem: ui
tags: [rbac, management-view, allocation, nunjucks, govuk-tabs, govuk-accordion, express]

# Dependency graph
requires:
  - phase: 06-rbac-ability-to-change-the-view-based-on-the-team-using-the-tool
    provides: Team config data, RBAC utility with filterTasksForTeam, role-select page, team-filtered dashboard
provides:
  - Team Lead management overview with workload distribution across 3 teams
  - Unallocated task table with View/Action and Allocate/Request links
  - Allocation page with team member radios and success banner
  - Cross-team allocation request page with optional reason textarea
  - Hardcoded cross-team request queue with Accept/Decline actions
  - Alternative layout exploration using govuk-accordion instead of tabs
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns: [simulated-allocation-deterministic, team-workload-aggregation, cross-team-request-queue]

key-files:
  created:
    - app/routes/v2/management.js
    - app/views/v2/management/overview.njk
    - app/views/v2/management/overview_experiment.njk
    - app/views/v2/management/allocation.njk
    - app/views/v2/management/requests.njk
  modified:
    - app/routes/v2/index.js
    - app/assets/sass/_v2.scss

key-decisions:
  - "Simulated allocation uses deterministic index pattern (0,3,6... to first caseworker, 1,4,7... to second, rest unallocated)"
  - "getTaskTeam reverse-lookup determines which team a task belongs to using same filter logic as filterTasksForTeam"
  - "Overview links to organisation view (not individual detail pages) for View and action, matching existing navigation pattern"
  - "Routes for allocation and request included in management.js alongside overview for co-location"

patterns-established:
  - "Management view pattern: team leads get management-focused view, can switch to caseworker dashboard via link"
  - "Success banner pattern: session flags cleared immediately after reading in GET handler"
  - "Alternative layout exploration: two design variants linked together for user research comparison"

requirements-completed: [RBAC-03, RBAC-07]

# Metrics
duration: 3min
completed: 2026-02-25
---

# Phase 6 Plan 02: Management View Summary

**Team Lead management view with workload dashboard, task allocation radios, cross-team request queue, and alternative layout exploration**

## Performance

- **Duration:** 3 min
- **Started:** 2026-02-25T10:20:49Z
- **Completed:** 2026-02-25T10:23:41Z
- **Tasks:** 2 of 3 (Task 3 is human-verify checkpoint)
- **Files modified:** 7

## Accomplishments
- Management overview with three-tab layout: workload stats, unallocated tasks, cross-team requests
- Allocation page with GOV.UK radios for selecting team member and success notification banner
- Cross-team request page with task details, team attribution, and optional reason textarea
- Alternative layout exploration using govuk-accordion for grouped unallocated tasks
- Success banners for both allocation and request completion flows

## Task Commits

Each task was committed atomically:

1. **Task 1: Create management overview route and template** - `3e313a7` (feat)
2. **Task 2: Create allocation and cross-team request pages** - `638337d` (feat)

**Plan metadata:** pending (checkpoint verification required)

## Files Created/Modified
- `app/routes/v2/management.js` - Management route handlers: overview, experiment, allocate, request-allocation
- `app/views/v2/management/overview.njk` - Three-tab management view with workload, tasks, requests
- `app/views/v2/management/overview_experiment.njk` - Alternative single-page layout with accordion
- `app/views/v2/management/allocation.njk` - Task allocation form with team member radios
- `app/views/v2/management/requests.njk` - Cross-team allocation request form with textarea
- `app/routes/v2/index.js` - Wired registerManagementRoutes into v2 router
- `app/assets/sass/_v2.scss` - Added v2-team-summary class for management view spacing

## Decisions Made
- Used deterministic index-based allocation simulation rather than random assignment for predictable prototype behaviour
- getTaskTeam function mirrors filterTasksForTeam logic in reverse to determine task ownership
- Linked "View and action" to organisation view rather than individual detail pages, consistent with existing caseworker navigation
- Included all management routes (overview, allocate, request) in single management.js file for co-location

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Included allocation and request routes in Task 1 management.js**
- **Found during:** Task 1
- **Issue:** The management.js route file needed all routes (GET/POST for allocate and request-allocation) defined together to avoid circular reference issues and to export cleanly
- **Fix:** Included all route handlers in Task 1's management.js creation; Task 2 focused on templates only
- **Files modified:** app/routes/v2/management.js
- **Verification:** Module loads successfully with all handlers
- **Committed in:** 3e313a7 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 missing critical)
**Impact on plan:** Route co-location is a minor structural change. All planned functionality is present. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All RBAC features complete pending human verification of all 6 role/team combinations
- Checkpoint Task 3 requires manual testing of team lead management view and caseworker filtered dashboards

---
*Phase: 06-rbac-ability-to-change-the-view-based-on-the-team-using-the-tool*
*Completed: 2026-02-25*
