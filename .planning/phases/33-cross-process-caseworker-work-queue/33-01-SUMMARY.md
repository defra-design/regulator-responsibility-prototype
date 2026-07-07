---
phase: 33-cross-process-caseworker-work-queue
plan: 01
subsystem: testing
tags: [jest, pure-lib, casework-queue, es5, node]

# Dependency graph
requires:
  - phase: 31-casework-dashboard
    provides: casework-engine.buildAllCases() case shape + severity comparator
  - phase: 32-allocation
    provides: casework-allocation.js pure-lib precedent + cw-caseworker-assignments map
provides:
  - Pure, session-free casework work-queue lib (app/lib/casework-queue.js)
  - Seven exported functions covering QUEUE-01..06 data logic
  - Jest coverage (13 tests) against the pure functions
affects: [33-02-route-builder, 33-03-caseworker-template]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Pure data-in/data-out lib mirroring casework-allocation.js (immutable inputs, ES5 var/function, named module.exports)"
    - "Composed pipeline function (buildQueue) layering filter -> exclude -> sort"

key-files:
  created:
    - app/lib/casework-queue.js
    - tests/lib/casework-queue.test.js
  modified: []

key-decisions:
  - "Implemented seven exports per PLAN.md spec (filterByProcess + buildQueue beyond PATTERNS.md's five) — plan is the source of truth"
  - "TASK_LABELS and REVIEW_SECTION kept as module-level maps inside the lib so label/section helpers are self-contained and unit-testable"
  - "sortSeverityFirst accepts processOrder as either process-key strings or objects with .key, building an index map for the tie-break"

patterns-established:
  - "Pattern 1: bracketed placeholder copy for all user-facing strings (never invent final copy)"
  - "Pattern 2: approved-person maps to plural approved-persons review-section token (RESEARCH Pitfall 5)"

requirements-completed: [QUEUE-01, QUEUE-02, QUEUE-03, QUEUE-04, QUEUE-05, QUEUE-06]

# Metrics
duration: 5min
completed: 2026-07-07
---

# Phase 33 Plan 01: Cross-process caseworker work-queue lib Summary

**Pure session-free `casework-queue.js` lib (allocated-to-me filter, actioned exclusion, severity-first sort, process filter, task-label + review-section maps) with 13 Jest tests covering QUEUE-01..06.**

## Performance

- **Duration:** ~5 min
- **Started:** 2026-07-07
- **Completed:** 2026-07-07
- **Tasks:** 2
- **Files modified:** 2 (both created)

## Accomplishments
- New `app/lib/casework-queue.js` — a pure Node.js lib with no Express/session/CoC/allocation imports, mirroring the Phase 32 `casework-allocation.js` precedent.
- Seven exported functions: `filterAssignedTo`, `excludeActioned`, `sortSeverityFirst`, `filterByProcess`, `taskLabelFor`, `reviewSectionFor`, `buildQueue`.
- Severity-first sort (red before amber, process-order tie-break) with the comparator copied verbatim from `getDashboardData`; immutable inputs throughout.
- `approved-person -> approved-persons` plural review-section mapping asserted.
- 13 Jest tests green; all six `jest -t` selectors from 33-VALIDATION.md resolve.

## Task Commits

Each task was committed atomically:

1. **Task 1: Create the pure queue lib app/lib/casework-queue.js** - `a8e05a9` (feat)
2. **Task 2: Jest tests tests/lib/casework-queue.test.js covering QUEUE-01..06** - `15be606` (test)

## Files Created/Modified
- `app/lib/casework-queue.js` - Pure queue logic: allocated-to-me filter, actioned exclusion, severity-first sort, process filter, task-label + review-section maps, composed buildQueue pipeline.
- `tests/lib/casework-queue.test.js` - 13 tests over QUEUE-01..06, mirroring casework-allocation.test.js (destructured require, fixtures block, describe-per-requirement, no-mutate assertions).

## Decisions Made
- Followed PLAN.md's seven-function export contract (PATTERNS.md listed five; the plan added `filterByProcess` and `buildQueue`). The plan is the spec — acceptance criteria explicitly require all seven.
- Kept `TASK_LABELS` / `REVIEW_SECTION` as module-level maps inside the lib for self-contained, testable helpers.
- `sortSeverityFirst` handles a `processOrder` of plain keys or `{ key }` objects, so the route can pass `PROCESS_META` directly.

## Deviations from Plan

None - plan executed exactly as written. All acceptance criteria and the `<verify>` automated checks passed on the first run.

## Issues Encountered

- **Pre-existing full-suite failures (out of scope).** `npm test` shows 15 failures in `tests/lib/companies-house.test.js` (5) and `tests/lib/coc-utils.test.js` (10). These files are untouched by Phase 33 and unrelated to the queue work — logged to `deferred-items.md`, not fixed (executor scope boundary). The relevant isolation criterion (E2E-03: no regression to the `casework-allocation` / `allocation` suites) holds — both pass, alongside the new `casework-queue` suite.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- The route builder (Plan 02) can now compose `buildQueue(...)` then `filterByProcess(...)` against verified logic, and use `taskLabelFor` / `reviewSectionFor` for per-row labels and deep links.
- The template (Plan 03) renders the resulting data object — model is locked, wording is bracketed placeholders for the content designer.

## Self-Check: PASSED

- FOUND: app/lib/casework-queue.js
- FOUND: tests/lib/casework-queue.test.js
- FOUND: .planning/phases/33-cross-process-caseworker-work-queue/33-01-SUMMARY.md
- FOUND commit: a8e05a9 (Task 1)
- FOUND commit: 15be606 (Task 2)

---
*Phase: 33-cross-process-caseworker-work-queue*
*Completed: 2026-07-07*
