---
phase: 01-foundation-and-data-layer
plan: 02
subsystem: data
tags: [case-management, tdd, jest, urgency-model, sla]

# Dependency graph
requires: []
provides:
  - buildTaskList() pure function for task transformation
  - sla-config.json with configurable thresholds
  - Jest test infrastructure (21 passing tests)
affects: [02-dashboard, 03-org-view, 04-task-actions, 05-allocation]

# Tech tracking
tech-stack:
  added: [jest]
  patterns:
    - "TDD with red/green/refactor cycle"
    - "Pure function data transformation (no side effects)"
    - "Configurable SLA thresholds via JSON"
    - "Dual urgency model: deadline-based and age-based"

key-files:
  created:
    - app/lib/case-management.js
    - app/data/sla-config.json
    - tests/lib/case-management.test.js
    - jest.config.js
  modified:
    - package.json

key-decisions:
  - "Dual urgency model: deadline-based (registration, packaging-data) using Apr 1 / Oct 1 deadlines, age-based (approved-person, org-details) using 28-day SLA"
  - "Yellow threshold at 75% for both models, red at 100%"
  - "Deduplication by orgId for registration and packaging-data tasks (handles compliance scheme expansion)"
  - "All thresholds configurable via sla-config.json, no magic numbers"
  - "Inject `now` parameter for deterministic testing"

patterns-established:
  - "Pure function pattern: buildTaskList(submissions, now) -> sorted task array"
  - "Task shape: { taskType, orgName, orgId, refNumber, submissionDate, daysWaiting, priority, personName, personId, producerType, typeLabel }"
  - "Priority object: { tier: 'overdue'|'approaching'|'on-track', colour: 'red'|'yellow'|'blue', label: string }"

requirements-completed: [FOUND-02, FOUND-03]

# Metrics
duration: 5min
completed: 2026-02-23
---

# Phase 1 Plan 2: Case Management Task Transformation Summary

**Core data engine: buildTaskList() transforms submissions into priority-sorted, urgency-tiered task array**

## Performance

- **Duration:** ~5 min
- **Completed:** 2026-02-23
- **Tasks:** 3 (RED, GREEN, REFACTOR)
- **Tests:** 21 passing
- **Files modified:** 5

## Accomplishments
- Built `buildTaskList()` pure function — the core data transformation engine
- Implemented dual urgency model: deadline-based for registration/packaging, age-based for approved-person/org-details
- Created sla-config.json with configurable thresholds (no magic numbers)
- Set up Jest test infrastructure with 21 comprehensive tests
- All four task types extracted correctly with deduplication
- Sorting: overdue first, then approaching, then on-track; older tasks first within tier

## Task Commits

Each task was committed atomically:

1. **RED: Failing tests + Jest config** - `d81c011` (test)
2. **GREEN: Implement case-management.js and sla-config** - `b90f39b` (feat)

## Files Created/Modified
- `app/lib/case-management.js` - Core task transformation utility (~360 lines)
- `app/data/sla-config.json` - Configurable SLA thresholds and deadlines
- `tests/lib/case-management.test.js` - 21 unit tests covering all task types, urgency models, sorting, edge cases
- `jest.config.js` - Jest configuration
- `package.json` - Added jest devDependency and test script

## Decisions Made
- Dual urgency model matches CONTEXT.md specifications exactly
- Yellow at 75%, red at 100% for both deadline-based and age-based
- Registration/packaging use Apr 1 and Oct 1 as fixed deadlines
- Approved-person/org-details use 28-day SLA
- Deduplication by orgId for registration and packaging (handles data-loader compliance scheme expansion)

## Deviations from Plan

None significant — REFACTOR phase was minimal as GREEN implementation was clean.

## Issues Encountered
- Agent hit tool permissions during execution; orchestrator completed remaining commits

## Next Phase Readiness
- buildTaskList() is ready for dashboard route integration (Phase 2)
- sla-config.json thresholds can be adjusted without code changes
- Jest infrastructure ready for additional tests

## Self-Check: PASSED

- All 4 created files exist at expected paths
- Both commits found: d81c011, b90f39b
- 21/21 tests passing

---
*Phase: 01-foundation-and-data-layer*
*Completed: 2026-02-23*
