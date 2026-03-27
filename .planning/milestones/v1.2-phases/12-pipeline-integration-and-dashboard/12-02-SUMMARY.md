---
phase: 12-pipeline-integration-and-dashboard
plan: 02
subsystem: ui
tags: [govuk, nunjucks, dashboard, prn, rag, obligations]

# Dependency graph
requires:
  - phase: 12-pipeline-integration-and-dashboard
    provides: PRN obligation pipeline (getObligationSummary, getOrgObligationsList, filterPrnOrgsForTeam)
provides:
  - PRN stat cards on team lead dashboard (red/amber/green counts)
  - PRN obligations table on both team lead and caseworker dashboards
  - Team-filtered PRN org list for caseworkers
affects: [13-org-obligations, 14-chase-actions]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - PRN stat cards reuse v2-dashboard-summary pattern with RAG-coloured numbers
    - PRN table uses .push() pattern for dynamic govukTable rows

key-files:
  created: []
  modified:
    - app/routes/v2/dashboard.js
    - app/views/v2/dashboard.njk

key-decisions:
  - "PRN section placed after all submission content in both views for clear visual separation"
  - "Caseworker PRN section renders unconditionally (when not enrolment) with empty state inside"

patterns-established:
  - "PRN dashboard integration: route loads data, filters by team, template renders stat cards + table"
  - "Empty state pattern for PRN: govukInsetText when no red/amber orgs exist"

requirements-completed: [PRN-DASH-01, PRN-DASH-02]

# Metrics
duration: 2min
completed: 2026-03-16
---

# Phase 12 Plan 02: Dashboard PRN Integration Summary

**PRN obligation stat cards (red/amber/green) and filterable obligations table wired into team lead and caseworker dashboard views**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-16T13:57:52Z
- **Completed:** 2026-03-16T13:59:32Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Dashboard route loads PRN summary counts and per-org obligation data, filtered by team for caseworkers
- Team lead dashboard shows PRN stat cards (Behind target / At risk / On track) linking to obligations table
- Both team lead and caseworker see PRN obligations table with org name, type, RAG tag, and aggregated percentage
- Enrolment team users see no PRN section; caseworkers see only their team's orgs
- Empty state message shown when no red/amber orgs exist

## Task Commits

Each task was committed atomically:

1. **Task 1: Add PRN data loading to dashboard route handler** - `7a18009` (feat)
2. **Task 2: Add PRN stat cards and obligations table to dashboard template** - `f58b7fe` (feat)

## Files Created/Modified
- `app/routes/v2/dashboard.js` - Added PRN imports, data loading, team filtering, template variable passing
- `app/views/v2/dashboard.njk` - Added PRN stat cards (team lead) and obligations table (both roles)

## Decisions Made
- PRN section placed after all submission content with visible section break for clear visual hierarchy
- Caseworker PRN section renders unconditionally (when not enrolment) -- empty state check is inside the section, not gating it

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Dashboard integration complete, ready for Phase 13 (org-level obligation detail views)
- PRN stat cards and table provide navigation entry points for org obligation pages

---
*Phase: 12-pipeline-integration-and-dashboard*
*Completed: 2026-03-16*
