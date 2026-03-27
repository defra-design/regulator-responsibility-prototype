---
phase: 07-api-client-and-environment
plan: 02
subsystem: data
tags: [json, submissions, companies-house, company-number]

# Dependency graph
requires:
  - phase: 07-01
    provides: "Mock Companies House data module with company number keys"
provides:
  - "submissions.json with companyNumber field linking orgs to Companies House lookups"
affects: [08-validation-logic, 09-route-integration-ui]

# Tech tracking
tech-stack:
  added: []
  patterns: ["companyNumber field on incorporated orgs, absent on sole traders"]

key-files:
  created: []
  modified:
    - "app/data/submissions.json"

key-decisions:
  - "Auto-generated company numbers start from 70000001 for non-mapped orgs"
  - "companyNumber field placed immediately after orgId for consistency"

patterns-established:
  - "companyNumber is the lookup key for Companies House API, separate from orgId"
  - "Sole traders excluded from company number assignment"

requirements-completed: [CHAPI-01, CHAPI-02, CHAPI-03, CHAPI-04]

# Metrics
duration: 1min
completed: 2026-02-27
---

# Phase 7 Plan 02: Data Bridge Summary

**Added companyNumber field to 123 submissions linking incorporated organisations to Companies House mock data keys**

## Performance

- **Duration:** 1 min
- **Started:** 2026-02-27T19:06:54Z
- **Completed:** 2026-02-27T19:08:13Z
- **Tasks:** 2
- **Files modified:** 1

## Accomplishments
- Added companyNumber field to all 123 incorporated organisations in submissions.json
- Mapped 6 specific organisations to mock data keys (10234567 through 60789012)
- Excluded 2 sole trader organisations from company number assignment
- All company numbers are unique 8-character strings placed after orgId

## Task Commits

Each task was committed atomically:

1. **Task 1: Add companyNumber field to submissions.json organisations** - `569a8a4` (feat)
2. **Task 2: Verify full test suite still passes** - no commit (verification only, no file changes)

## Files Created/Modified
- `app/data/submissions.json` - Added companyNumber field to 123 incorporated organisations

## Decisions Made
- Auto-generated company numbers for non-mapped orgs use sequential pattern starting from 70000001
- companyNumber placed immediately after orgId in JSON object key ordering for readability

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- Pre-existing test failures in case-management.test.js and dashboard.test.js (8 failures) confirmed as unrelated to submissions.json changes -- same failures exist before and after the data modification

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- submissions.json now has companyNumber fields bridging to Companies House mock data
- Phase 8 (Validation Logic) can use companyNumber to look up company profiles and officers
- Phase 9 (Route Integration + UI) can display Companies House data alongside submission details

---
*Phase: 07-api-client-and-environment*
*Completed: 2026-02-27*
