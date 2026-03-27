---
phase: 03-organisation-view
plan: 01
subsystem: ui
tags: [nunjucks, express, search, breadcrumbs, grouping]

# Dependency graph
requires:
  - phase: 02-dashboard
    provides: "Dashboard page, detail routes, buildTaskList, groupTasks"
provides:
  - "groupTasksByOrg utility for grouping tasks by organisation"
  - "Organisation view page at /v2/organisation?orgId=X"
  - "Dashboard search by org name, ID, or reference number"
affects: [03-02, 04-task-actions]

# Tech tracking
tech-stack:
  added: []
  patterns: ["org-centric grouping via groupTasksByOrg", "GET-based search with query params"]

key-files:
  created:
    - app/views/v2/organisation.njk
  modified:
    - app/lib/case-management.js
    - app/routes/v2/dashboard.js
    - app/views/v2/dashboard.njk
    - tests/lib/case-management.test.js

key-decisions:
  - "Search uses GET query params (not POST) for bookmarkable/shareable URLs"
  - "Organisation view overrides beforeContent block entirely for breadcrumbs (no back link)"
  - "Detail links from org view carry from=org&orgId context params for back navigation"

patterns-established:
  - "Org view breadcrumbs: Dashboard > Org Name (no back link)"
  - "Search results as govuk-list with hint text showing org ID and task count"

requirements-completed: [ORG-01, ORG-03, ORG-04]

# Metrics
duration: 2min
completed: 2026-02-24
---

# Phase 3 Plan 1: Organisation View Summary

**Organisation view page with tasks grouped by type, dashboard search by name/ID/ref, and groupTasksByOrg utility with 6 unit tests**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-24T09:24:05Z
- **Completed:** 2026-02-24T09:26:25Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- groupTasksByOrg utility that groups flat task arrays by orgId with byType sub-grouping, plus 6 passing unit tests
- Organisation view page at /v2/organisation?orgId=X showing breadcrumbs, org summary, and tasks grouped by type with detail links
- Dashboard search form that finds organisations by name, ID, or reference number with results and no-results states

## Task Commits

Each task was committed atomically:

1. **Task 1: Add groupTasksByOrg utility and unit tests** - `427261e` (feat)
2. **Task 2: Create organisation view page, search on dashboard, and org view route** - `f5df9a9` (feat)

## Files Created/Modified
- `app/lib/case-management.js` - Added groupTasksByOrg function and export
- `tests/lib/case-management.test.js` - Added 6 unit tests for groupTasksByOrg
- `app/routes/v2/dashboard.js` - Added search logic to dashboard route, new /organisation route
- `app/views/v2/organisation.njk` - New org view template with breadcrumbs, summary list, tasks by type
- `app/views/v2/dashboard.njk` - Added search form and search results section

## Decisions Made
- Search uses GET query params rather than POST for bookmarkable URLs
- Organisation view overrides the beforeContent block entirely to show breadcrumbs instead of back link
- Detail links from org view carry from=org and orgId context parameters for future back navigation (03-02)
- Removed .slice(0, 10) from dashboard submissions load so search can find all orgs

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Organisation view complete, ready for 03-02 (context-aware back links and clickable org name on detail pages)
- Detail links already carry from=org&orgId params that 03-02 will use for back navigation

---
*Phase: 03-organisation-view*
*Completed: 2026-02-24*
