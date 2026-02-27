---
phase: 08-validation-logic
plan: 01
subsystem: validation
tags: [name-matching, role-mapping, companies-house, pure-functions]

requires:
  - phase: 07-api-client
    provides: Companies House API client with response wrapper pattern
  - phase: 08-validation-logic-00
    provides: Test scaffold with 50 tests covering CHVAL-01 through CHVAL-05
provides:
  - Person validation module (person-validator.js) with 7 exported functions
  - Name normalisation pipeline (CH format and submitted format)
  - Role mapping lookup table
  - Company status checking
  - Structured validation results (green/amber/red/not-checked)
affects: [09-route-integration]

tech-stack:
  added: []
  patterns: [pure-function-module, structured-result-objects, name-normalisation-pipeline]

key-files:
  created: [app/lib/person-validator.js]
  modified: []

key-decisions:
  - "buildCompanyStatus takes (profileResult, submittedName) signature to match test contract from 08-00"
  - "Unmapped roles produce amber with descriptive reason text rather than red"

patterns-established:
  - "Pure function validator: takes data in, returns structured results, no side effects"
  - "Result shape: { status, reason, matchedOfficer } for each person"

requirements-completed: [CHVAL-01, CHVAL-02, CHVAL-03, CHVAL-04, CHVAL-05]

duration: 2min
completed: 2026-02-27
---

# Phase 08 Plan 01: Person Validator Implementation Summary

**Pure-function person validation module with name normalisation, role mapping, and structured green/amber/red/not-checked results for comparing submission data against Companies House officers**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-27T22:19:17Z
- **Completed:** 2026-02-27T22:20:46Z
- **Tasks:** 2
- **Files modified:** 1

## Accomplishments
- Implemented person-validator.js with all 7 exported functions matching the test contract from 08-00
- All 50 tests pass green on first run with no modifications needed
- Full test suite confirms no regressions (8 pre-existing failures in unrelated suites unchanged)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create person-validator.js with name normalisation, role mapping, and validation functions** - `dd4db38` (feat)
2. **Task 2: Run full test suite to verify no regressions** - no commit (verification only, no files changed)

## Files Created/Modified
- `app/lib/person-validator.js` - Pure function validation module: parseChName, parseSubmittedName, namesMatch, mapRole, buildCompanyStatus, validatePerson, validateSubmission

## Decisions Made
- buildCompanyStatus function signature follows the test contract from 08-00: `(profileResult, submittedName)` rather than `(submission, profileResult)` as suggested in the plan text. validateSubmission calls it with the correct arguments.
- Unmapped roles (e.g. "Environmental Officer") produce amber status with reason "has no Companies House equivalent" rather than red, as recommended in 08-RESEARCH.md.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- person-validator.js is ready for Phase 9 route integration
- validateSubmission accepts (submission, profileResult, officersResult) and returns structured results
- Results include summary counts for dashboard display
- Pre-existing test failures in case-management.test.js and dashboard.test.js are unrelated to this module

## Self-Check: PASSED

- app/lib/person-validator.js: FOUND
- Commit dd4db38: FOUND
- 50/50 tests passing: VERIFIED

---
*Phase: 08-validation-logic*
*Completed: 2026-02-27*
