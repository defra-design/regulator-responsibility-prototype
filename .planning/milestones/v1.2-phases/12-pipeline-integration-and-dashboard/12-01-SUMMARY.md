---
phase: 12-pipeline-integration-and-dashboard
plan: 01
subsystem: data-pipeline
tags: [prn, rag-calculator, team-config, obligations]

# Dependency graph
requires:
  - phase: 11-prn-data-foundation
    provides: prn-obligations.json dataset and RAG calculator functions
provides:
  - getOrgObligationsList function returning red/amber orgs with aggregated data
  - filterPrnOrgsForTeam function for team-scoped filtering
  - prn-evidence task type in team-config.json
affects: [12-02-dashboard-ui, 13-org-obligations, 14-chase-actions]

# Tech tracking
tech-stack:
  added: []
  patterns: [synthetic-ref-numbers, team-filtered-org-lists, aggregated-percentage-calculation]

key-files:
  created: []
  modified:
    - app/data/team-config.json
    - app/lib/prn-obligations.js

key-decisions:
  - "Green orgs excluded from dashboard list — only red/amber need regulator attention"
  - "Synthetic refNumbers use PRN-YYYY-orgId format for allocation system compatibility"
  - "typeLabel derived from producerSize field rather than stored separately"

patterns-established:
  - "PRN org list pattern: getOrgObligationsList returns structured objects ready for govukTable rendering"
  - "Team filtering pattern: filterPrnOrgsForTeam maps team keys to producerSize values"

requirements-completed: [PRN-INT-01, PRN-INT-02]

# Metrics
duration: 2min
completed: 2026-03-16
---

# Phase 12 Plan 01: Pipeline Integration Summary

**PRN team config and data pipeline functions returning red/amber orgs with aggregated percentages, worst RAG status, and team-scoped filtering**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-16T13:55:02Z
- **Completed:** 2026-03-16T13:57:00Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Added prn-evidence task type to compliance-schemes and direct-producers teams (not enrolment)
- Built getOrgObligationsList returning 16 red/amber orgs with aggregated percentages, synthetic refNumbers, and typeLabels
- Built filterPrnOrgsForTeam splitting 8 CS / 8 DP orgs correctly, with enrolment returning empty array
- All 149 existing tests pass with no regressions

## Task Commits

Each task was committed atomically:

1. **Task 1: Add prn-evidence task type to team-config.json** - `dd52421` (chore)
2. **Task 2: Add getOrgObligationsList and filterPrnOrgsForTeam** - `12aaac4` (feat)

## Files Created/Modified
- `app/data/team-config.json` - Added prn-evidence to CS and DP team taskTypes arrays
- `app/lib/prn-obligations.js` - Added getOrgObligationsList and filterPrnOrgsForTeam functions with exports

## Decisions Made
- Green orgs excluded from dashboard list — only red/amber need regulator attention
- Synthetic refNumbers use PRN-YYYY-orgId format for allocation system compatibility
- typeLabel derived from producerSize field rather than stored separately

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Data pipeline functions ready for Plan 02 dashboard route and template rendering
- getOrgObligationsList provides structured data matching govukTable row format
- filterPrnOrgsForTeam ready for team-scoped dashboard views
- No blockers

---
*Phase: 12-pipeline-integration-and-dashboard*
*Completed: 2026-03-16*
