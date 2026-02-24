---
phase: 02-dashboard
plan: 01
subsystem: ui
tags: [nunjucks, express, dashboard, govuk, sass]

# Dependency graph
requires:
  - phase: 01-foundation
    provides: "buildTaskList() case management utility and data-loader"
provides:
  - "Dashboard page at /v2/dashboard with grouped task cards"
  - "groupTasks() pure function for grouping and summarising tasks"
  - "task-card.njk reusable include for rendering task cards"
  - "v2 SCSS card and dashboard styles"
affects: [02-dashboard-plan-02, 03-org-view, 04-task-actions]

# Tech tracking
tech-stack:
  added: []
  patterns: [task-card-include, grouped-grid-layout, workload-summary]

key-files:
  created:
    - app/routes/v2/dashboard.js
    - app/views/v2/dashboard.njk
    - app/views/v2/includes/task-card.njk
    - tests/routes/dashboard.test.js
  modified:
    - app/routes/v2/index.js
    - app/views/v2/regulator-index.njk
    - app/assets/sass/_v2.scss

key-decisions:
  - "Hardcoded userName as 'Sarah' with TODO for Phase 5 dynamic user"
  - "Used for-loop (not reduce) in groupTasks to preserve sort order"
  - "Pre-format submissionDate in route handler to avoid Date issues in Nunjucks"

patterns-established:
  - "Task card include pattern: pass task variable in loop scope to v2/includes/task-card.njk"
  - "Route registration pattern: registerXRoutes(router) exported and called in index.js"
  - "Dashboard summary: typeCounts object for per-type count display"

requirements-completed: [DASH-01, DASH-02, DASH-03, DASH-04]

# Metrics
duration: 3min
completed: 2026-02-24
---

# Phase 02 Plan 01: Dashboard Summary

**Grouped task dashboard with urgency-tagged cards in 2x2 responsive grid, workload summary, and 6 passing unit tests**

## Performance

- **Duration:** 3 min
- **Started:** 2026-02-24T06:52:57Z
- **Completed:** 2026-02-24T06:55:49Z
- **Tasks:** 3
- **Files modified:** 7

## Accomplishments
- groupTasks pure function with 6 passing unit tests covering grouping, sort preservation, counts, empty input, and date formatting
- Dashboard route handler integrating loadSubmissions, buildTaskList, and groupTasks
- Dashboard page with personalised greeting, workload summary, and 2x2 responsive grid of task groups
- Reusable task-card include showing org name link, urgency tag, ref number, type label, submission date, days waiting, and person name

## Task Commits

Each task was committed atomically:

1. **Task 1: Create groupTasks pure function and unit tests** - `585a761` (feat)
2. **Task 2: Complete dashboard route handler and register routes** - `be0d113` (feat)
3. **Task 3: Create dashboard template, task card include, and SCSS styles** - `d050ea7` (feat)

## Files Created/Modified
- `app/routes/v2/dashboard.js` - Dashboard route handler with groupTasks function and registerDashboardRoutes
- `app/views/v2/dashboard.njk` - Dashboard page template with workload summary and grouped task grid
- `app/views/v2/includes/task-card.njk` - Reusable task card include for individual task rendering
- `tests/routes/dashboard.test.js` - 6 unit tests for groupTasks pure function
- `app/routes/v2/index.js` - Updated to register dashboard routes
- `app/views/v2/regulator-index.njk` - Added "Go to your dashboard" start button
- `app/assets/sass/_v2.scss` - Card styling and dashboard summary spacing

## Decisions Made
- Hardcoded userName as 'Sarah' with TODO comment for Phase 5 dynamic user support
- Used simple for-loop in groupTasks (not reduce) to guarantee sort order preservation
- Pre-formatted submissionDate to string in route handler to avoid Date object rendering issues in Nunjucks templates
- Used govuk-spacing() and $govuk-border-colour from GOV.UK Frontend Sass for consistent spacing

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Dashboard page is live at /v2/dashboard and ready for visual verification
- Task card links point to /v2/{taskType}/details?ref={refNumber} which will be built in Plan 02
- groupTasks function is exported and testable independently
- All 27 tests pass (6 dashboard + 21 case-management)

---
*Phase: 02-dashboard*
*Completed: 2026-02-24*
