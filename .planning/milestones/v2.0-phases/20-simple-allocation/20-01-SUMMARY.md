---
phase: 20-simple-allocation
plan: 01
subsystem: api
tags: [allocation, filtering, session, team-config]

# Dependency graph
requires:
  - phase: 19-non-submission
    provides: "CoC route handler and filtering library"
provides:
  - "getAllRegulators helper for team member lookup"
  - "Session-based allocation data layer (v3-coc-allocations)"
  - "Assign POST route with banner flag"
  - "Review cert enrichment with assignedTo/assignedToId"
  - "Assigned-to filter group in coc-filtering.js"
affects: [20-simple-allocation]

# Tech tracking
tech-stack:
  added: []
  patterns: ["Session-based allocation map (orgId -> regulatorId)", "Round-robin seed allocation"]

key-files:
  created: []
  modified:
    - app/routes/v3/certificates-of-compliance.js
    - app/lib/coc-filtering.js

key-decisions:
  - "Round-robin seeding uses first 3 regulators (modulo 3) across 6 certs"
  - "Allocation stored as orgId-to-regulatorId map in session, not JSON"
  - "Unassigned is a filter value alongside regulator IDs"

patterns-established:
  - "getAllRegulators: single helper for extracting team members from team-config.json"
  - "Enrichment before filtering: assignedTo/assignedToId added to certs before filter pipeline runs"

requirements-completed: [COC-ALLOC-01, COC-ALLOC-02]

# Metrics
duration: 2min
completed: 2026-03-17
---

# Phase 20 Plan 01: Allocation Data Layer Summary

**Session-based certificate allocation with round-robin seeding, assign POST route, and assigned-to filtering**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-17T19:25:40Z
- **Completed:** 2026-03-17T19:27:38Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- getAllRegulators helper extracts 9 unique regulators from team-config.json
- Review tab seeds 6 allocations via round-robin on first visit, enriches all certs with assignedTo data
- POST route stores orgId-to-regulatorId mapping and sets success banner flag
- Filtering library supports assigned-to filter with OR-within/AND-between logic including "unassigned"

## Task Commits

Each task was committed atomically:

1. **Task 1: Add allocation data layer to route handler** - `3f97c36` (feat)
2. **Task 2: Extend filtering library with assigned-to filter** - `823b378` (feat)

## Files Created/Modified
- `app/routes/v3/certificates-of-compliance.js` - getAllRegulators, seed allocation, assign POST, enrichment, detail page assignedToName
- `app/lib/coc-filtering.js` - selectedAssignedTo in filter values, Filter 5 for assigned-to, clear and hasActive updates

## Decisions Made
- Round-robin seeding uses first 3 regulators (modulo 3) for realistic spread without needing team assignment logic
- Allocation stored in session (v3-coc-allocations) as a flat orgId-to-regulatorId map for simplicity
- "unassigned" treated as a filter value alongside regulator IDs in the assigned-to filter group

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Route handler passes regulators array and justAssigned to templates (ready for UI)
- Detail page receives assignedToName for display
- Filter library ready for assigned-to checkbox group in filter panel

---
*Phase: 20-simple-allocation*
*Completed: 2026-03-17*
