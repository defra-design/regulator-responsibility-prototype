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
  - "Dashboard page at /v2/dashboard with tabbed task tables grouped by type"
  - "groupTasks() pure function for grouping, tier sub-grouping, and category assignment"
  - "Infographic-style workload summary with anchor links"
  - "v2 SCSS dashboard summary styles"
affects: [02-dashboard-plan-02, 03-org-view, 04-task-actions]

# Tech tracking
tech-stack:
  added: []
  patterns: [tabbed-table-layout, infographic-summary, category-assignment, tier-sub-grouping]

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
  - "Registration and packaging-data use category tabs (Direct producer, Compliance scheme, Mid-year changes) instead of SLA tabs"
  - "Approved persons use SLA tier tabs (Overdue, Approaching SLA, On track)"
  - "Dashboard data capped to first 10 submissions (~18 tasks) for prototype readability"
  - "Built govuk-tabs markup manually to allow HTML (govukTag) inside tab labels"
  - "Infographic summary with large numbers and anchor link bylines on grey background"

patterns-established:
  - "Route registration pattern: registerXRoutes(router) exported and called in index.js"
  - "Dashboard summary: typeCounts object for per-type count display with anchor links"
  - "Tab rendering: manual govuk-tabs markup for HTML labels, with taskTable macro for DRY table rendering"

requirements-completed: [DASH-01, DASH-02, DASH-03, DASH-04]

# Metrics
duration: 3min
completed: 2026-02-24
---

# Phase 02 Plan 01: Dashboard Summary

**Tabbed task dashboard with infographic summary, category/tier tabs, govukTable rows, and 7 passing unit tests**

## Performance

- **Duration:** 3 min
- **Started:** 2026-02-24T06:52:57Z
- **Completed:** 2026-02-24T06:55:49Z
- **Tasks:** 3
- **Files modified:** 7

## Accomplishments
- groupTasks pure function with 7 passing unit tests covering grouping, sort preservation, counts, empty input, date formatting, and byTier sub-grouping
- Dashboard route handler integrating loadSubmissions, buildTaskList, and groupTasks with category assignment
- Infographic-style workload summary with large numbers and anchor link bylines on light grey background
- Stacked full-width sections with govukTabs per group — registration/packaging-data use category tabs (Direct producer, Compliance scheme, Mid-year changes) with purple/turquoise/orange tags; approved-person uses SLA tier tabs (Overdue, Approaching SLA, On track)
- Task data displayed as govukTable rows (organisation link, reference, type, submitted date, days waiting) instead of cards

## Task Commits

Each task was committed atomically:

1. **Task 1: Create groupTasks pure function and unit tests** - `585a761` (feat)
2. **Task 2: Complete dashboard route handler and register routes** - `be0d113` (feat)
3. **Task 3: Create dashboard template, task card include, and SCSS styles** - `d050ea7` (feat)

## Post-Execution Design Refinements
- Replaced 2x2 card grid with stacked full-width sections and govukTable rows
- Added govukTabs with coloured govukTag count badges per tab
- Changed registration/packaging-data tabs from SLA tiers to submission categories
- Added infographic-style summary with large numbers, anchor link bylines, grey background
- Capped data to first 10 submissions for prototype readability
- Removed task-card.njk usage from dashboard (file retained but unused)

## Files Created/Modified
- `app/routes/v2/dashboard.js` - Dashboard route handler with groupTasks (byTier + byCategory), category assignment, registerDashboardRoutes
- `app/views/v2/dashboard.njk` - Dashboard page with infographic summary, stacked sections, category/tier tabs, table rows
- `app/views/v2/includes/task-card.njk` - Reusable task card include (retained but no longer used on dashboard)
- `tests/routes/dashboard.test.js` - 7 unit tests for groupTasks pure function
- `app/routes/v2/index.js` - Updated to register dashboard routes
- `app/views/v2/regulator-index.njk` - Added "Go to your dashboard" start button
- `app/assets/sass/_v2.scss` - Infographic summary styles with large numbers, anchor links, grey background

## Decisions Made
- Hardcoded userName as 'Sarah' with TODO comment for Phase 5 dynamic user support
- Used simple for-loop in groupTasks (not reduce) to guarantee sort order preservation
- Pre-formatted submissionDate to string in route handler to avoid Date object rendering issues in Nunjucks templates
- Built govuk-tabs markup manually (not via macro) to allow govukTag HTML inside tab labels
- Registration/packaging-data tasks assigned to categories by cycling through direct-producer, compliance-scheme, mid-year-changes

## Deviations from Plan

Design significantly refined post-execution through iterative user feedback:
- Card-based layout replaced with tabbed tables for space efficiency
- Infographic summary replaced bulleted count list
- Category-based tabs replaced SLA-based tabs for registration and packaging data sections

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Dashboard page is live at /v2/dashboard and ready for visual verification
- Task links in tables point to /v2/{taskType}/details?ref={refNumber} built in Plan 02
- groupTasks function is exported and testable independently
- All 28 tests pass (7 dashboard + 21 case-management)

---
*Phase: 02-dashboard*
*Completed: 2026-02-24*
