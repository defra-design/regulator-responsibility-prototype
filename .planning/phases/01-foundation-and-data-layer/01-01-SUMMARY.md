---
phase: 01-foundation-and-data-layer
plan: 01
subsystem: infra
tags: [govuk-prototype-kit, nunjucks, scss, versioning]

# Dependency graph
requires: []
provides:
  - v2 version scaffold with routes, layout, includes, SCSS, and landing page
  - v2 registered in config.json as current version (order 0)
affects: [02-data-layer, all-subsequent-v2-plans]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "v2 version scaffold following v1 conventions"
    - "Simplified before-content include (no changelog modal, no language selector)"

key-files:
  created:
    - app/routes/v2/index.js
    - app/views/layouts/v2.njk
    - app/views/v2/regulator-index.njk
    - app/views/v2/includes/before-content.njk
    - app/views/v2/includes/footer.njk
    - app/assets/sass/_v2.scss
  modified:
    - app/config.json
    - app/routes.js
    - app/assets/sass/application.scss

key-decisions:
  - "Simplified v2 before-content by removing v1-specific changelog modal and language selector"
  - "v2 footer copied identically from v1 (no changes needed)"

patterns-established:
  - "v2 layout: extends layouts/main.html, sets bodyClasses to version, includes version-scoped before-content and footer"
  - "v2 pages: extend layouts/version.njk using dynamic version variable"

requirements-completed: [FOUND-01]

# Metrics
duration: 1min
completed: 2026-02-23
---

# Phase 1 Plan 1: v2 Version Scaffold Summary

**v2 version scaffold with routes, layout, includes, SCSS, and landing page -- independent of v1**

## Performance

- **Duration:** 1 min
- **Started:** 2026-02-23T21:01:40Z
- **Completed:** 2026-02-23T21:02:52Z
- **Tasks:** 2
- **Files modified:** 9

## Accomplishments
- Created v2 route scaffold with setupRouter("/v2")
- Built v2 layout, before-content, and footer includes (simplified from v1)
- Registered v2 in config.json as current version (order 0, "Release 18")
- Wired v2 into routes.js and application.scss

## Task Commits

Each task was committed atomically:

1. **Task 1: Create v2 route, layout, includes, and landing page** - `9a8aaf6` (feat)
2. **Task 2: Wire v2 into config, routes, and SCSS** - `cf3a6e0` (feat)

## Files Created/Modified
- `app/routes/v2/index.js` - v2 router scoped to /v2
- `app/views/layouts/v2.njk` - v2 layout extending main.html
- `app/views/v2/regulator-index.njk` - v2 landing page
- `app/views/v2/includes/before-content.njk` - Phase banner and back link (no changelog/language selector)
- `app/views/v2/includes/footer.njk` - Footer with help contact details
- `app/assets/sass/_v2.scss` - v2-scoped style wrapper
- `app/config.json` - Added v2 as order 0 with "Release 18" display name
- `app/routes.js` - Added require("./routes/v2")
- `app/assets/sass/application.scss` - Added @import "v2.scss"

## Decisions Made
- Simplified v2 before-content by removing v1-specific changelog modal trigger button and language selector include -- these are v1 features not needed in v2
- Copied v1 footer identically to v2 -- same contact details and licence info apply

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- v2 scaffold is ready for data layer work (Plan 02)
- /v2/regulator-index is navigable and renders with v2 layout
- v1 is completely unaffected

## Self-Check: PASSED

- All 6 created files exist at expected paths
- Both commits found: 9a8aaf6, cf3a6e0

---
*Phase: 01-foundation-and-data-layer*
*Completed: 2026-02-23*
