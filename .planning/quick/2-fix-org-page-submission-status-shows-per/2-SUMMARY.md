---
phase: quick
plan: 2
subsystem: ui
tags: [nunjucks, govuk-summary-list, organisation-page]

requires:
  - phase: 09-route-integration
    provides: CH validation UI and person validation results
provides:
  - Correct submission status display on approved-person tab
  - Conditional CH match row for validated person types only
affects: [organisation-page, approved-person-tab]

tech-stack:
  added: []
  patterns: [conditional-summary-rows-push-pattern]

key-files:
  created: []
  modified:
    - app/views/v2/organisation.njk

key-decisions:
  - "Active tasks always show Pending as submission status, matching registration tab pattern"

patterns-established:
  - "Conditional summary list rows: use .push() to add rows only when person type matches"

requirements-completed: []

duration: <1min
completed: 2026-03-02
---

# Quick Task 2: Fix Org Page Submission Status and CH Match Row

**Approved-person tab now shows submission-level Pending status and conditionally renders CH match row only for Approved/Delegated person types**

## Performance

- **Duration:** <1 min
- **Started:** 2026-03-02T09:09:33Z
- **Completed:** 2026-03-02T09:10:02Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Status row shows submission-level "Pending" tag instead of person applicationStatus
- Companies House match row only appears for Approved person and Delegated person types
- Admin user and Basic user entries no longer show irrelevant CH match row

## Task Commits

1. **Task 1: Fix submission status and conditional CH match row** - `d4f4d49` (fix)

## Files Created/Modified
- `app/views/v2/organisation.njk` - Removed personStatus lookup, hardcoded Pending tag for active tasks; made CH match summary row conditional on person type using .push() pattern

## Decisions Made
- Active tasks always display "Pending" as submission status, consistent with the registration tab pattern already established in the template

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Organisation page approved-person tab now correctly displays status and conditionally shows CH data
- No blockers

---
*Quick task: 2*
*Completed: 2026-03-02*

## Self-Check: PASSED
