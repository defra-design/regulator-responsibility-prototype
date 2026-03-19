---
phase: 15-coc-data-foundation
plan: 02
subsystem: lib
tags: [utility, pure-functions, obligations, certificates, coc, tdd]

# Dependency graph
requires:
  - phase: 15-coc-data-foundation
    plan: 01
    provides: certificates.json with per-material obligation data
provides:
  - "getObligationStatus() — derives met/not-met/partial from materials object"
  - "isAutoApproveCandidate() — identifies certs eligible for auto-approval"
  - "getMaterialBreakdown() — sorted per-material array with shortfall/surplus"
affects: [16-coc-portfolio-dashboard, 17-coc-review-page, 18-coc-actions]

# Tech tracking
tech-stack:
  added: []
  patterns: [pure-function-utility, tdd-red-green, derived-status-at-read-time]

key-files:
  created: [app/lib/coc-utils.js, tests/lib/coc-utils.test.js]
  modified: []

key-decisions:
  - "Pure functions with no internal data imports — follows prn-obligations.js pattern"
  - "Late submissions excluded from auto-approve candidates (require manual review due to lateness)"
  - "Empty/undefined materials returns not-met (defensive default)"

patterns-established:
  - "Obligation status derived at read time, not stored in JSON"
  - "Auto-approve = met + Pending + Submitted (all three required)"
  - "Material breakdown sorted alphabetically with shortfall/surplus calculations"

requirements-completed: [COC-DATA-02]

# Metrics
duration: 2min
completed: 2026-03-16
---

# Phase 15 Plan 02: CoC Utilities Summary

**Pure function utility module deriving obligation status (met/not-met/partial), auto-approve candidacy, and per-material breakdown from certificate data**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-16T21:42:07Z
- **Completed:** 2026-03-16T21:44:18Z
- **Tasks:** 1 (TDD: RED + GREEN)
- **Files modified:** 2

## Accomplishments
- Created coc-utils.js with 3 exported pure functions following prn-obligations.js pattern
- 19 passing Jest tests covering all obligation statuses, auto-approve criteria, and material breakdown
- Verified against all 25 certificate records: 6 met, 6 not-met, 9 partial, 5 auto-approve candidates

## Task Commits

Each task was committed atomically:

1. **Task 1 (RED): Failing tests for coc-utils** - `1e2c0fd` (test)
2. **Task 1 (GREEN): Implement coc-utils obligation calculator** - `905a3dd` (feat)

## Files Created/Modified
- `app/lib/coc-utils.js` - Obligation status calculator, auto-approve candidacy check, material breakdown utility
- `tests/lib/coc-utils.test.js` - 19 Jest tests covering all functions and edge cases

## Data Verification Results

| Metric | Value |
|--------|-------|
| Submitted certs with 'met' status | 6 |
| Submitted certs with 'not-met' status | 6 |
| Submitted certs with 'partial' status | 9 |
| Auto-approve candidates (met + Pending + Submitted) | 5 |

## Decisions Made
- Pure functions with no internal data imports — callers pass data in, matching the prn-obligations.js established pattern
- Late submissions excluded from auto-approve candidates per user decision (they need review due to lateness)
- Empty or undefined materials defensively returns 'not-met' rather than throwing

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- coc-utils.js ready for consumption by Phase 16 (portfolio dashboard route/template)
- Functions are pure and stateless — no session or request dependencies
- Material breakdown provides sorted data ready for govukTable rendering

---
*Phase: 15-coc-data-foundation*
*Completed: 2026-03-16*
