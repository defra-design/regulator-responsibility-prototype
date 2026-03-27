---
phase: 06-rbac-ability-to-change-the-view-based-on-the-team-using-the-tool
plan: 01
subsystem: ui
tags: [rbac, session, middleware, express, nunjucks, govuk-radios]

# Dependency graph
requires:
  - phase: 04-task-actions
    provides: Dashboard with task grouping, org view, action flows, session flag patterns
provides:
  - Team config data with 3 teams, member names, and filter mappings
  - RBAC utility with filterTasksForTeam, attachCurrentUser middleware, requireRole guard
  - Role-select landing page with team and role radios
  - Team-filtered dashboard and org view for caseworkers
  - Cross-team search toggle for caseworkers
  - Dynamic userName from session-based role selection
  - User context bar in header with team/role info and change link
affects: [06-02-management-view, allocation]

# Tech tracking
tech-stack:
  added: []
  patterns: [session-based-rbac, team-filtering-middleware, role-guard-redirect]

key-files:
  created:
    - app/data/team-config.json
    - app/lib/rbac.js
    - app/views/v2/role-select.njk
    - app/routes/v2/role-select.js
  modified:
    - app/routes/v2/index.js
    - app/routes/v2/dashboard.js
    - app/views/v2/includes/before-content.njk
    - app/views/v2/dashboard.njk
    - app/views/v2/organisation.njk
    - app/assets/sass/_v2.scss

key-decisions:
  - "filterTasksForTeam uses typeLabel prefix matching (startsWith 'Compliance scheme') for CS/DP distinction"
  - "requireRole middleware skips paths ending in /role-select and /regulator-index"
  - "Cross-team search re-derives unfiltered pending tasks from full task list"
  - "Organisation view includes user context bar inline (custom beforeContent block)"

patterns-established:
  - "Session-based RBAC: v2-team and v2-role session keys with attachCurrentUser middleware"
  - "Role guard redirect: requireRole middleware redirects to /v2/role-select when no role set"
  - "Team filtering: caseworkers get filtered views, team leads see all tasks"

requirements-completed: [RBAC-01, RBAC-02, RBAC-04, RBAC-05, RBAC-06, RBAC-08]

# Metrics
duration: 4min
completed: 2026-02-25
---

# Phase 6 Plan 01: RBAC Foundation Summary

**Session-based RBAC with team/role selector, team-filtered dashboard and org views, cross-team search toggle, and user context bar**

## Performance

- **Duration:** 4 min
- **Started:** 2026-02-25T10:15:06Z
- **Completed:** 2026-02-25T10:19:06Z
- **Tasks:** 2
- **Files modified:** 10

## Accomplishments
- Role selector landing page with 3 teams and 2 roles using GOV.UK radios
- RBAC utility with team-based task filtering, user context middleware, and role guard
- Dashboard and org view filter tasks by team domain for caseworkers; team leads see all
- Cross-team search toggle allows caseworkers to search beyond their domain
- User context bar displays name, team, role, and change link in header area
- Redirect guard prevents dashboard access without role selection

## Task Commits

Each task was committed atomically:

1. **Task 1: Create team config data, RBAC utility, and role-select page** - `66e2e41` (feat)
2. **Task 2: Wire middleware and add team filtering to dashboard, org view, header, and search** - `1cae047` (feat)

**Plan metadata:** pending (docs: complete plan)

## Files Created/Modified
- `app/data/team-config.json` - Team definitions with 3 teams, member names, filter mappings, role labels
- `app/lib/rbac.js` - filterTasksForTeam, attachCurrentUser middleware, requireRole guard
- `app/views/v2/role-select.njk` - Landing page with team and role radio selection
- `app/routes/v2/role-select.js` - POST handler redirecting caseworkers to dashboard, team leads to management
- `app/routes/v2/index.js` - Wired RBAC middleware and role-select routes
- `app/routes/v2/dashboard.js` - Added team filtering for caseworkers, dynamic userName, cross-team search
- `app/views/v2/includes/before-content.njk` - Added user context bar with team/role info
- `app/views/v2/dashboard.njk` - Added cross-team search checkbox for caseworkers
- `app/views/v2/organisation.njk` - Added user context bar to custom beforeContent block
- `app/assets/sass/_v2.scss` - Added v2-user-context styling

## Decisions Made
- Used typeLabel prefix matching ("Compliance scheme") rather than type array checking for team filtering -- more reliable after data-loader normalisation
- requireRole middleware checks path.endsWith() for flexibility with nested routes
- Cross-team search re-derives full unfiltered pending tasks rather than storing them separately
- Organisation view includes its own user context bar since it overrides beforeContent

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Added user context bar to organisation.njk**
- **Found during:** Task 2
- **Issue:** Organisation view has a custom beforeContent block (breadcrumbs instead of back link) so the shared before-content.njk user context bar would not appear
- **Fix:** Added inline user context bar to organisation.njk beforeContent block
- **Files modified:** app/views/v2/organisation.njk
- **Verification:** User context bar now visible on both dashboard and org view
- **Committed in:** 1cae047 (Task 2 commit)

**2. [Rule 2 - Missing Critical] Added SCSS for v2-user-context bar**
- **Found during:** Task 2
- **Issue:** Plan did not specify styling for the user context bar; without it the elements would stack vertically
- **Fix:** Added v2-user-context class with flex layout, baseline alignment, and border-bottom
- **Files modified:** app/assets/sass/_v2.scss
- **Verification:** User context bar displays inline with proper spacing
- **Committed in:** 1cae047 (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (2 missing critical)
**Impact on plan:** Both auto-fixes necessary for correct display of user context. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- RBAC foundation complete with team filtering, role guard, and user context
- Ready for Plan 02: Team Lead management view with allocation interface and cross-team request queue
- Team leads currently redirect to /v2/management which does not yet exist (will be built in Plan 02)

---
*Phase: 06-rbac-ability-to-change-the-view-based-on-the-team-using-the-tool*
*Completed: 2026-02-25*
