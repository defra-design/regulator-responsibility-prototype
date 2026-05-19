---
phase: 26-coc-dashboard-progress-overview-with-half-doughnut-charts
plan: 01
subsystem: ui
tags: [scss, conic-gradient, nunjucks-includes, half-doughnut, dashboard]

# Dependency graph
requires:
  - phase: 24-accept-and-cancel-actions
    provides: Session override pattern and enriched certificate counts
provides:
  - totalOrgs route variable for dashboard denominator
  - SCSS classes for half-doughnut charts and big-stat numbers
  - Reusable progress-dashboard-charts.njk include
  - Reusable progress-dashboard-stats.njk include
affects: [26-02 variant pages]

# Tech tracking
tech-stack:
  added: []
  patterns: [conic-gradient half-doughnut arc, percentage-to-gradient-stop mapping]

key-files:
  created:
    - app/views/v3/mvp/coc/includes/progress-dashboard-charts.njk
    - app/views/v3/mvp/coc/includes/progress-dashboard-stats.njk
  modified:
    - app/routes/v3/mvp-coc.js
    - app/assets/sass/_v3.scss

key-decisions:
  - "Used 0.5 multiplier to map 0-100% to 0-50% conic-gradient arc for half-circle display"
  - "Inline style for conic-gradient since each chart has dynamic colour and stop values"

patterns-established:
  - "Half-doughnut via conic-gradient: outer container overflow:hidden clips to semicircle, inner cutout creates ring"
  - "Dashboard include data contract: submittedCount, notSubmittedCount, acceptedCount, cancelledCount, totalOrgs"

requirements-completed: [DASH-01, DASH-02, DASH-03, DASH-04]

# Metrics
duration: 2min
completed: 2026-03-27
---

# Phase 26 Plan 01: Dashboard Building Blocks Summary

**totalOrgs route data, half-doughnut and big-stat SCSS classes, and two reusable Nunjucks includes for charts and stats dashboard variants**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-27T16:02:26Z
- **Completed:** 2026-03-27T16:04:11Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- Added totalOrgs variable to certificate list route render call
- Created SCSS classes for half-doughnut chart (conic-gradient arc with cutout) and big-stat typography
- Built two reusable Nunjucks includes with identical 2x2 grid layout and data contract

## Task Commits

Each task was committed atomically:

1. **Task 1: Add totalOrgs to route handler and create SCSS classes** - `2587026` (feat)
2. **Task 2: Create reusable Nunjucks includes for charts and stats** - `402d216` (feat)

## Files Created/Modified
- `app/routes/v3/mvp-coc.js` - Added totalOrgs calculation and render variable
- `app/assets/sass/_v3.scss` - Added v3-progress-dashboard, v3-half-doughnut, v3-big-stat, v3-progress-label classes
- `app/views/v3/mvp/coc/includes/progress-dashboard-charts.njk` - Half-doughnut charts include with conic-gradient arcs
- `app/views/v3/mvp/coc/includes/progress-dashboard-stats.njk` - Big-stat numbers include with large typographic counts

## Decisions Made
- Used inline style for conic-gradient since each chart requires dynamic colour and gradient stop values that cannot be set via class alone
- Applied 0.5 multiplier to map percentage (0-100) to gradient stop (0-50) for the semicircular arc display

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Known Stubs
None - all includes are fully wired to route data.

## Next Phase Readiness
- Both includes are ready for consumption by variant page templates in Plan 02
- SCSS compiles without errors
- Route passes all required data variables

---
*Phase: 26-coc-dashboard-progress-overview-with-half-doughnut-charts*
*Completed: 2026-03-27*
