---
phase: 07-api-client-and-environment
plan: 01
subsystem: api
tags: [companies-house, api-client, mock-data, caching, rate-limiting, dotenv]

# Dependency graph
requires:
  - phase: 06-rbac
    provides: "Working prototype with submissions.json data model"
provides:
  - "Companies House API client module (getCompanyProfile, getCompanyOfficers)"
  - "Mock data fallback for 7 organisations mapped to submissions.json"
  - "Consistent response wrapper pattern { success, data, error, meta }"
  - "In-memory cache with 30-minute TTL"
  - "Rate limiter (600 requests per 5 minutes)"
affects: [08-validation-logic, 09-route-integration]

# Tech tracking
tech-stack:
  added: [dotenv]
  patterns: [api-client-with-mock-fallback, response-wrapper-pattern, sliding-window-rate-limiter]

key-files:
  created:
    - app/lib/companies-house.js
    - app/data/mock/companies-house-mock.js
    - tests/lib/companies-house.test.js
    - example.env
  modified:
    - package.json

key-decisions:
  - "Used dotenv for environment variable loading rather than hard-coded config"
  - "Mock mode auto-activates when API key is absent or set to placeholder value"
  - "Officer names stored in CH format (SURNAME, Forename) in mock data for realistic testing"
  - "Response wrapper shape is identical across success, error, and mock modes"

patterns-established:
  - "API client pattern: sanitise input, check mock mode, check cache, check rate limit, fetch, map, cache, return wrapper"
  - "Response wrapper: { success: boolean, data: object|null, error: { code, message }|null, meta: { source, cached, responseTime } }"
  - "Mock data keyed by company number with null return for unknown companies"

requirements-completed: [CHAPI-01, CHAPI-02, CHAPI-03, CHAPI-04]

# Metrics
duration: 3min
completed: 2026-02-27
---

# Phase 7 Plan 01: API Client Module Summary

**Companies House API client with mock fallback, in-memory caching, rate limiting, and 24-test suite covering all CHAPI requirements**

## Performance

- **Duration:** 3 min
- **Started:** 2026-02-27T19:01:20Z
- **Completed:** 2026-02-27T19:04:42Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- Companies House API client module with getCompanyProfile and getCompanyOfficers that works in both mock and live modes
- Mock data for 7 companies (including 1 dissolved) mapped to submissions.json organisations with realistic CH-format data
- 24 unit tests covering mock mode, live mode (mocked fetch), sanitisation, caching, and rate limiting -- all passing

## Task Commits

Each task was committed atomically:

1. **Task 1: Create example.env, mock data module, and API client module** - `8b600bc` (feat)
2. **Task 2: Write comprehensive unit tests for all CHAPI requirements** - `45c6b1b` (test)

## Files Created/Modified
- `app/lib/companies-house.js` - API client with mock fallback, caching, rate limiting, error handling
- `app/data/mock/companies-house-mock.js` - Mock company and officer data for 7 organisations
- `tests/lib/companies-house.test.js` - 24 unit tests covering all four CHAPI requirements
- `example.env` - Template showing COMPANIES_HOUSE_API_KEY variable
- `package.json` - Added dotenv dependency

## Decisions Made
- Used dotenv for environment variable loading -- standard Node.js pattern for secret management
- Mock mode auto-activates when API key is absent or set to the placeholder value "your_api_key_here"
- Officer names in mock data use Companies House format (SURNAME, Forename) for realistic testing
- Included a dissolved company (99999990) in mock data for Phase 8 company status checks

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Installed missing dotenv dependency**
- **Found during:** Task 1 (API client module creation)
- **Issue:** dotenv package not installed in the project, require('dotenv') would fail
- **Fix:** Ran `npm install dotenv --save`
- **Files modified:** package.json
- **Verification:** Module loads successfully, dotenv injects env vars
- **Committed in:** 8b600bc (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Essential for module to load. No scope creep.

## Issues Encountered
- Pre-existing test failures in case-management.test.js and dashboard.test.js (8 failures) -- unrelated to this plan, not addressed per scope boundary rules

## User Setup Required
None - no external service configuration required. The module runs in mock mode by default. Users can optionally add a `.env` file with a real API key using `example.env` as template.

## Next Phase Readiness
- API client module is ready for Phase 8 (Validation Logic) to import and call
- Phase 7 Plan 02 will add companyNumber fields to submissions.json to link organisations to their mock CH data
- Mock data includes deliberate mismatches (e.g., Olivia Foster not in CH officers for Acme) for validation testing in Phase 8

---
*Phase: 07-api-client-and-environment*
*Completed: 2026-02-27*
