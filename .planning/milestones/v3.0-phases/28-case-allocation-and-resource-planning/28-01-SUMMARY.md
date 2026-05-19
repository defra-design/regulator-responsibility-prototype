---
phase: 28-case-allocation-and-resource-planning
plan: 01
subsystem: ui
tags: [nunjucks, express, allocation, scss, govuk-prototype-kit]

# Dependency graph
requires:
  - phase: 27-bulk-email-notifications-for-producers
    provides: m2 milestone pattern, enrichCertificates duplication pattern
provides:
  - m3-allocation route file with all allocation helpers and route handlers
  - overview page with stats panel and workload table
  - v3-m3-stats SCSS classes
  - session-based allocation model keyed by orgId
affects: [28-02, 28-03]

# Tech tracking
tech-stack:
  added: []
  patterns: [orgId-keyed allocation map, custom-count distribution, addAllocationData enrichment layer]

key-files:
  created:
    - app/routes/v3/m3-allocation.js
    - app/views/v3/m3/allocation/overview.njk
  modified:
    - app/routes/v3/index.js
    - app/assets/sass/_v3.scss

key-decisions:
  - "Allocation map uses orgId as key (not composite task key) so resubmissions auto-route to same caseworker"
  - "Duplicated enrichCertificates into m3 route file for self-containment per milestone architecture"
  - "distributeByCustomCounts uses sequential pool assignment rather than round-robin"

patterns-established:
  - "m3 allocation route pattern: enrichCertificates + addAllocationData pipeline"
  - "v3-m3-stats BEM-style SCSS with orange/green emphasis modifiers"

requirements-completed: [D-01, D-02, D-03, D-05, D-06, D-07, D-09, D-10, D-12, D-14]

# Metrics
duration: 4min
completed: 2026-04-01
---

# Phase 28 Plan 01: Allocation route file and team overview page

**M3 allocation route file with session-based orgId allocation map, custom-count distribution, team lead overview with stats panel and per-caseworker workload table**

## Performance

- **Duration:** 4 min
- **Started:** 2026-04-01T20:19:20Z
- **Completed:** 2026-04-01T20:23:23Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- Created m3-allocation.js with all helpers (enrichCertificates, addAllocationData, getTeamMembers, getWorkloadBreakdown, distributeByCustomCounts) and 10 route handlers
- Built overview template with 3-card stats panel, workload breakdown table, success banners, and unallocated cases table
- Added v3-m3-stats SCSS classes replicating the v2-management-stats pattern with orange/green emphasis

## Task Commits

Each task was committed atomically:

1. **Task 1: Create m3-allocation route file with helpers and all routes, register in index.js** - `4abba09` (feat)
2. **Task 2: Create overview template and SCSS stats classes** - `5d52fef` (feat)

## Files Created/Modified
- `app/routes/v3/m3-allocation.js` - All m3 allocation route handlers, session key constants, enrichment helpers
- `app/views/v3/m3/allocation/overview.njk` - Team lead workload overview page with stats and tables
- `app/routes/v3/index.js` - Added registerM3AllocationRoutes registration
- `app/assets/sass/_v3.scss` - Added v3-m3-stats classes for stat cards

## Decisions Made
- Allocation map uses orgId as key (not composite task key from v2) -- ensures resubmissions auto-route to same caseworker per D-02
- Duplicated enrichCertificates into m3 route file for self-containment per established milestone architecture pattern
- distributeByCustomCounts iterates members sequentially and assigns custom counts from pool, not round-robin

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Route file has all helpers and routes ready for Plan 02 (distribute-settings, distribute-review, assign templates)
- Plan 03 (my-certs and certificates variants) can build on the addAllocationData pipeline
- SCSS stats classes ready for reuse in other m3 pages

---
*Phase: 28-case-allocation-and-resource-planning*
*Completed: 2026-04-01*
