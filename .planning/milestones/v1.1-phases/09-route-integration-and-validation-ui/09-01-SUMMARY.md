---
phase: 09-route-integration-and-validation-ui
plan: 01
subsystem: api, ui
tags: [companies-house, validation, nunjucks, async, session-caching]

# Dependency graph
requires:
  - phase: 07-companies-house-api
    provides: "getCompanyProfile, getCompanyOfficers API client"
  - phase: 08-validation-logic
    provides: "validateSubmission pure function for person matching"
provides:
  - "Async organisation route with CH validation, session caching, officer name formatting"
  - "Shared person-validation.njk include for green/amber/red/unavailable/company-warning states"
affects: [09-02]

# Tech tracking
tech-stack:
  added: []
  patterns: [async-route-with-try-catch, session-validation-cache, officer-name-formatting]

key-files:
  created:
    - app/views/v2/includes/person-validation.njk
  modified:
    - app/routes/v2/dashboard.js

key-decisions:
  - "Try/catch wraps only validation block, not entire handler — page renders without validation on failure"
  - "formatOfficerName is a local helper in dashboard.js, not exported — only used in this route"
  - "formattedMatchedName added to personResults in route handler for template simplicity"

patterns-established:
  - "Session cache pattern: v2-validation-results stores both validation and formatted officers per orgId"
  - "Graceful degradation: validation failure yields null validationResult, page renders normally"

requirements-completed: [CHUI-01, CHUI-02, CHUI-03, CHUI-04, CHUI-05, CHUI-06]

# Metrics
duration: 3min
completed: 2026-03-01
---

# Phase 09 Plan 01: Route Integration and Validation UI Summary

**Async CH validation in organisation route with shared Nunjucks include rendering green/amber/red/unavailable match states**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-01T21:02:26Z
- **Completed:** 2026-03-01T21:05:38Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Organisation route handler calls CH API asynchronously for approved-person tasks, with session caching
- Officer names formatted from "SURNAME, Forename" to "Forename Surname" for template display
- Shared validation include renders all 5 states: verified (green), partial match (amber), no match (red), not-checked, and API unavailable
- Company status warning renders for dissolved/inactive companies

## Task Commits

Each task was committed atomically:

1. **Task 1: Add async validation to organisation route handler** - `e1534d9` (feat)
2. **Task 2: Create shared person-validation.njk include** - `2c859d3` (feat)

## Files Created/Modified
- `app/routes/v2/dashboard.js` - Added CH imports, formatOfficerName helper, async validation with session caching
- `app/views/v2/includes/person-validation.njk` - Shared include for all validation match states

## Decisions Made
- Try/catch wraps only the validation block rather than the entire handler, so the page always renders with existing data even if validation throws
- formatOfficerName kept as local helper in dashboard.js since it is only needed in this route
- formattedMatchedName pre-computed in route handler and added to personResults to avoid fragile Nunjucks string manipulation

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Restructured try/catch scope**
- **Found during:** Task 1
- **Issue:** Plan specified try/catch wrapping entire handler body with redirect on catch, but this would lose all page context on any error including non-validation ones
- **Fix:** Wrapped only the validation block in try/catch, so page renders with null validationResult on failure
- **Files modified:** app/routes/v2/dashboard.js
- **Verification:** Module loads successfully, page would render without validation data on error

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Better error handling than originally specified. No scope creep.

## Issues Encountered
- 8 pre-existing test failures in case-management.test.js and dashboard.test.js confirmed to exist before changes (not caused by this plan)

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Validation data flows from route to template as `validationResult` and `formattedOfficers`
- person-validation.njk ready for inclusion in organisation.njk (Phase 09-02)
- All existing tests continue to pass at same level (125/133)

---
*Phase: 09-route-integration-and-validation-ui*
*Completed: 2026-03-01*
