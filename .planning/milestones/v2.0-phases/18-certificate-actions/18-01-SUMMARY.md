---
phase: 18-certificate-actions
plan: 01
subsystem: ui
tags: [govuk-prototype-kit, nunjucks, express, session-management, certificate-actions]

# Dependency graph
requires:
  - phase: 17-certificate-detail
    provides: Detail page with pre-wired banner flags and CH validation
  - phase: 16-certificate-list-and-filtering
    provides: List page with review/tracking/completed tabs and filtering
provides:
  - GET/POST handlers for approve, query, cancel certificate actions
  - Session status override mechanism (coc-status-overrides) for tab filtering
  - Approve confirm page template
  - actionData passed to detail template for query/cancel details rendering
affects: [18-02-certificate-action-templates]

# Tech tracking
tech-stack:
  added: []
  patterns: [session-status-overrides-for-prototype-state-changes]

key-files:
  created:
    - app/views/v3/certificates-of-compliance/approve-certificate.njk
  modified:
    - app/routes/v3/certificates-of-compliance.js

key-decisions:
  - "Session override mechanism modifies cert display without changing JSON data"
  - "Approve confirm uses single green button, no yes/no radios per user decision"
  - "Back links use explicit hrefs to detail page, not history.back()"

patterns-established:
  - "coc-status-overrides: session object keyed by orgId with reviewStatus, actionDate, and action-specific data"
  - "Action POST handlers set both banner flag and status override, then redirect to detail"

requirements-completed: [COC-ACT-01, COC-ACT-04, COC-ACT-05, COC-ACT-06]

# Metrics
duration: 3min
completed: 2026-03-17
---

# Phase 18 Plan 01: Certificate Action Routes Summary

**Approve/query/cancel route handlers with session status override mechanism and approve confirm page**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-17T14:02:03Z
- **Completed:** 2026-03-17T14:04:39Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Added 6 route handlers (3 GET, 3 POST) for approve, query, and cancel certificate actions
- Integrated session override mechanism into getReviewCertificates and getCompletedCertificates helpers
- Created approve confirm page template following GOV.UK confirm page pattern
- Detail route now applies session overrides and passes actionData to template

## Task Commits

Each task was committed atomically:

1. **Task 1: Add action route handlers and session override mechanism** - `2f1e146` (feat)
2. **Task 2: Create approve certificate confirm page template** - `80026ee` (feat)

## Files Created/Modified
- `app/routes/v3/certificates-of-compliance.js` - Added 6 route handlers, session override mechanism in list/detail helpers
- `app/views/v3/certificates-of-compliance/approve-certificate.njk` - Confirm page with heading, green button, cancel link

## Decisions Made
- Session override mechanism stores action data in `coc-status-overrides` session key, keyed by orgId, to modify display without changing source JSON
- Approve confirm page uses single green button (no yes/no radios) per user decision documented in CONTEXT.md
- Back links use explicit href to certificate-details page rather than history.back() for reliable navigation
- Query route pre-builds checkbox items with shortfall labels for not-met materials

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All route handlers ready for Plan 02's query and cancel form templates
- actionData available in detail template for rendering query/cancel details sections
- Session override mechanism tested via module load verification
- Plan 02 needs to create: query-certificate.njk, cancel-certificate.njk, and update certificate-details.njk with action buttons, banners, and action details sections

---
*Phase: 18-certificate-actions*
*Completed: 2026-03-17*
