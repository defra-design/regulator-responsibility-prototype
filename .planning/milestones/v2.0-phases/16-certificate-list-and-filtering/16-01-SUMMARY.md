---
phase: 16-certificate-list-and-filtering
plan: 01
subsystem: api
tags: [filtering, routing, coc, prn-obligations, express]

# Dependency graph
requires:
  - phase: 15-data-foundation-and-v3-scaffold
    provides: coc-utils.js obligation status utilities and certificates.json data
provides:
  - Per-tab filtering library (coc-filtering.js) with 12 functions
  - Route module serving enriched certificate data per tab
  - Entry point link on v3 regulator index
affects: [16-02 template plan, CoC review page, CoC actions]

# Tech tracking
tech-stack:
  added: []
  patterns: [per-tab session key namespacing, tab-specific filter/clear/hasActive function sets]

key-files:
  created:
    - app/lib/coc-filtering.js
    - app/routes/v3/certificates-of-compliance.js
  modified:
    - app/routes/v3/index.js
    - app/views/v3/regulator-index.njk

key-decisions:
  - "Tab-specific session key prefixes (coc-, coc-tracking-, coc-completed-) prevent filter state leaking between tabs"
  - "getAllOrgObligationsForTracking includes green orgs unlike getOrgObligationsList which excludes them"
  - "Auto-approve candidates sorted first in review tab for quick triage"

patterns-established:
  - "Per-tab filter namespacing: each tab gets its own session prefix and dedicated get/filter/hasActive/clear functions"
  - "Tab-aware clear route: single clear endpoint reads tab query param to clear correct filter set"

requirements-completed: [COC-LIST-01, COC-LIST-02, COC-LIST-06, COC-LIST-07]

# Metrics
duration: 3min
completed: 2026-03-17
---

# Phase 16 Plan 01: Backend Plumbing Summary

**Per-tab filtering library and route module serving enriched CoC data across review, tracking, and completed tabs**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-17T08:43:18Z
- **Completed:** 2026-03-17T08:47:00Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- Created coc-filtering.js with 12 exported functions covering all 3 tabs with distinct session key namespaces
- Route module enriches certificates with obligation status, auto-approve flag, and materials summary
- Tracking tab includes ALL orgs (green included) from prn-obligations, not just red/amber
- Entry point link added to v3 regulator index page

## Task Commits

Each task was committed atomically:

1. **Task 1: Create coc-filtering.js library** - `28bbee7` (feat)
2. **Task 2: Create route module, register, add entry link** - `165647f` (feat)

## Files Created/Modified
- `app/lib/coc-filtering.js` - Per-tab filtering with AND/OR logic, 12 exported functions
- `app/routes/v3/certificates-of-compliance.js` - Route module with 3-tab data pipeline and enrichment
- `app/routes/v3/index.js` - Registers CoC routes via registerCocRoutes
- `app/views/v3/regulator-index.njk` - Entry point link to CoC list page

## Decisions Made
- Tab-specific session key prefixes (coc-, coc-tracking-, coc-completed-) prevent filter state leaking between tabs
- getAllOrgObligationsForTracking is a route-level helper (not exported from prn-obligations.js) since it's specific to the CoC tracking view
- Auto-approve candidates sorted first in review tab for quick regulatory triage

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Route module serves correct data per tab, ready for template (Plan 02) to render
- Filter values available in session for filter panel UI
- Pagination object ready for govukPagination macro

---
*Phase: 16-certificate-list-and-filtering*
*Completed: 2026-03-17*
