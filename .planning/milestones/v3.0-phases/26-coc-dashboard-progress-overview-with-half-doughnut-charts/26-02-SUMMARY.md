---
phase: 26-coc-dashboard-progress-overview-with-half-doughnut-charts
plan: 02
subsystem: ui
tags: [nunjucks-variants, design-exploration, route-refactor]

# Dependency graph
requires:
  - phase: 26-01
    provides: Dashboard include files and SCSS classes
provides:
  - Charts variant page at /v3/mvp/coc/certificates--charts
  - Stats variant page at /v3/mvp/coc/certificates--stats
  - getCertificatesRenderData shared helper function
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns: [shared route helper extraction, design variant pages]

key-files:
  created:
    - app/views/v3/mvp/coc/certificates--charts.njk
    - app/views/v3/mvp/coc/certificates--stats.njk
  modified:
    - app/routes/v3/mvp-coc.js

key-decisions:
  - "Extracted getCertificatesRenderData helper to share data logic across 3 route handlers"
  - "Added totalOrgs to render data alongside Plan 01 dependency"

patterns-established:
  - "Shared route helper pattern: extract render data into function, call from multiple GET handlers"

requirements-completed: [DASH-05, DASH-06]

# Metrics
duration: 2min
completed: 2026-03-27
---

# Phase 26 Plan 02: Dashboard Variant Pages Summary

**Two design variant pages (charts and stats) with shared route helper for comparing dashboard approaches**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-27T16:07:39Z
- **Completed:** 2026-03-27T16:10:00Z
- **Tasks:** 1 of 2 (Task 2 is checkpoint:human-verify)
- **Files modified:** 3

## Accomplishments
- Created certificates--charts.njk variant with half-doughnut dashboard include inserted between deadline banner and search panel
- Created certificates--stats.njk variant with big-stat typography include at the same insertion point
- Refactored route handler to extract getCertificatesRenderData shared helper, eliminating code triplication
- Added totalOrgs calculation to render data for dashboard denominator
- Both variant pages contain identical tab navigation, search, and table functionality to the base page

## Task Commits

Each task was committed atomically:

1. **Task 1: Create both variant page templates with dashboard includes and route handlers** - `2c2b2de` (feat)
2. **Task 2: Visual verification of both dashboard variants** - checkpoint:human-verify (pending)

## Files Created/Modified
- `app/views/v3/mvp/coc/certificates--charts.njk` - Full certificates page with progress-dashboard-charts include
- `app/views/v3/mvp/coc/certificates--stats.njk` - Full certificates page with progress-dashboard-stats include
- `app/routes/v3/mvp-coc.js` - Extracted getCertificatesRenderData helper, added 2 variant route handlers

## Decisions Made
- Extracted data-fetching logic into getCertificatesRenderData function shared across all 3 certificate list routes (base + 2 variants) rather than duplicating the logic
- Added totalOrgs calculation inline since Plan 01 adds it to the main repo but this worktree needed it independently

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Known Stubs
None - both variant pages are fully wired to route data via shared helper.

## Next Phase Readiness
- Both variant pages are accessible at their URLs
- Checkpoint:human-verify pending for visual verification

---
*Phase: 26-coc-dashboard-progress-overview-with-half-doughnut-charts*
*Completed: 2026-03-27*
