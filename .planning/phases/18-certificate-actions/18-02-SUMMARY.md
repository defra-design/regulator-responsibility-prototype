---
phase: 18-certificate-actions
plan: 02
subsystem: ui
tags: [nunjucks, govuk-frontend, certificates, form-pages, action-workflows]

# Dependency graph
requires:
  - phase: 18-certificate-actions/01
    provides: Route handlers for approve/query/cancel POST and GET, session override mechanism
provides:
  - Query certificate form template with material checkboxes and character count reason
  - Cancel certificate form template with reason and re-submission radios
  - Detail page action buttons with contextual display per review status
  - Detail page action details sections for queried and cancelled certificates
  - Updated banner text with email notification note
affects: [19-non-submission, 20-notes-email]

# Tech tracking
tech-stack:
  added: []
  patterns: [contextual-action-buttons, action-details-summary-list, session-driven-ui-sections]

key-files:
  created:
    - app/views/v3/certificates-of-compliance/query-certificate.njk
    - app/views/v3/certificates-of-compliance/cancel-certificate.njk
  modified:
    - app/views/v3/certificates-of-compliance/certificate-details.njk

key-decisions:
  - "Query button uses govuk-button--secondary (not destructive) per UI-SPEC"
  - "Cancel button uses govuk-button--warning (red/destructive) for clear visual hierarchy"
  - "Queried certs show Approve + Cancel buttons for re-review path"
  - "Terminal states (Approved, Cancelled) show no action buttons"

patterns-established:
  - "Contextual action buttons: conditional govuk-button-group based on cert.reviewStatus"
  - "Action details section: govukSummaryList rendered from actionData session override"

requirements-completed: [COC-ACT-02, COC-ACT-03, COC-ACT-05, COC-ACT-07]

# Metrics
duration: 2min
completed: 2026-03-17
---

# Phase 18 Plan 02: Certificate Action Templates Summary

**Query and cancel form pages with material checkboxes, character count fields, and detail page action buttons with contextual display per review status**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-17T14:06:41Z
- **Completed:** 2026-03-17T14:08:45Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Query form with material checkboxes (not-met pre-selected) and 500-char reason field
- Cancel form with reason field, inline re-submission radios, and red warning button
- Detail page shows contextual action buttons per review status (Pending: 3, Queried: 2, terminal: 0)
- Query/cancel details sections display action metadata after POST redirects
- All three banner texts include email notification note

## Task Commits

Each task was committed atomically:

1. **Task 1: Create query and cancel form page templates** - `8a6c987` (feat)
2. **Task 2: Update detail page with action buttons, action details, and banner text** - `90af6d8` (feat)

## Files Created/Modified
- `app/views/v3/certificates-of-compliance/query-certificate.njk` - Query form with material checkboxes and character count reason
- `app/views/v3/certificates-of-compliance/cancel-certificate.njk` - Cancel form with reason and re-submission radios
- `app/views/v3/certificates-of-compliance/certificate-details.njk` - Action buttons, action details sections, updated banners, explicit back link

## Decisions Made
- Query "Send query" button uses govuk-button--secondary (not destructive) — queries are informational, not terminal
- Cancel "Cancel certificate" button uses govuk-button--warning (red) — destructive action with clear visual hierarchy
- Queried certificates show Approve + Cancel buttons for re-review after query response
- Terminal states (Approved, Cancelled) show no action buttons — within prototype scope
- Back link changed from history.back to explicit list page URL to avoid POST redirect issues

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All three certificate action flows (approve, query, cancel) are complete end-to-end
- Phase 19 (non-submission) can proceed independently
- Phase 20 (notes and email) can build on the action patterns established here

---
*Phase: 18-certificate-actions*
*Completed: 2026-03-17*
