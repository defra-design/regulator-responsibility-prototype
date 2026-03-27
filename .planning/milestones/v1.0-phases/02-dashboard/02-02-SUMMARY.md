---
phase: 02-dashboard
plan: 02
subsystem: ui
tags: [nunjucks, express, detail-pages, govuk, summary-list]

# Dependency graph
requires:
  - phase: 02-dashboard
    provides: "Dashboard page with task cards linking to detail pages"
  - phase: 01-foundation
    provides: "buildTaskList() and loadSubmissions() for task data"
provides:
  - "Detail pages at /v2/{task-type}/details?ref=... for all four task types"
  - "Approved person detail includes personId disambiguation"
  - "Back-to-dashboard navigation from all detail pages"
affects: [03-org-view, 04-task-actions]

# Tech tracking
tech-stack:
  added: []
  patterns: [detail-page-route, query-param-task-lookup, personId-disambiguation]

key-files:
  created:
    - app/views/v2/registration/details.njk
    - app/views/v2/packaging-data/details.njk
    - app/views/v2/approved-person/details.njk
    - app/views/v2/org-details/details.njk
  modified:
    - app/routes/v2/dashboard.js
    - app/views/v2/includes/task-card.njk

key-decisions:
  - "Detail routes added inside existing registerDashboardRoutes function rather than separate module"
  - "Task lookup rebuilds full task list per request (acceptable for prototype, no caching needed)"
  - "Approved person uses personId query parameter to disambiguate shared refNumbers"

patterns-established:
  - "Detail page pattern: GET /{taskType}/details?ref=... looks up task from buildTaskList"
  - "Back link pattern: set showBackLink/backLinkHref/backLinkText then include before-content.njk"
  - "PersonId disambiguation: task-card conditionally appends &personId= to approved-person links"

requirements-completed: [TASK-01]

# Metrics
duration: 1min
completed: 2026-02-24
---

# Phase 02 Plan 02: Detail Pages Summary

**Placeholder detail pages for all four task types with summary list display, back-to-dashboard navigation, and personId disambiguation for approved persons**

## Performance

- **Duration:** 1 min
- **Started:** 2026-02-24T06:58:29Z
- **Completed:** 2026-02-24T06:59:53Z
- **Tasks:** 1
- **Files modified:** 6

## Accomplishments
- Four detail page templates (registration, packaging-data, approved-person, org-details) with govukSummaryList showing task info
- Detail routes in dashboard.js that look up tasks by ref and taskType query parameters
- Approved person links include personId for disambiguation; detail page shows person name
- Registration and packaging data pages include producer type field
- Task card include updated to conditionally append personId to approved-person links

## Task Commits

Each task was committed atomically:

1. **Task 1: Create detail page routes and placeholder templates for all four task types** - `be904ba` (feat)

## Files Created/Modified
- `app/views/v2/registration/details.njk` - Registration task detail page with producer type
- `app/views/v2/packaging-data/details.njk` - Packaging data task detail page with producer type
- `app/views/v2/approved-person/details.njk` - Approved person detail page with person name
- `app/views/v2/org-details/details.njk` - Organisation details task detail page
- `app/routes/v2/dashboard.js` - Added four GET detail routes inside registerDashboardRoutes
- `app/views/v2/includes/task-card.njk` - Updated link href to include personId for approved-person tasks

## Decisions Made
- Detail routes added inside existing registerDashboardRoutes function to keep all dashboard-related routes co-located
- Each detail route rebuilds the full task list from loadSubmissions/buildTaskList (acceptable for prototype performance)
- Approved person uses personId query parameter to disambiguate when multiple persons share the same refNumber

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All four detail pages are accessible from dashboard task cards
- Phase 4 (Task Actions) will replace inset text placeholders with full content and action buttons
- Detail route pattern established: future phases can add more data to the task object and template

---
*Phase: 02-dashboard*
*Completed: 2026-02-24*
