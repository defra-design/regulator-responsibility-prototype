---
phase: 21-organisation-notes-and-email
plan: 03
subsystem: ui
tags: [express, session, email-flow, activity-log, govuk-prototype-kit]

# Dependency graph
requires:
  - phase: 21-organisation-notes-and-email
    provides: Email template files (email-organisation.njk, email-edit.njk, email-check.njk) and getEmailTemplateContent helper
provides:
  - 6 email flow route handlers (GET/POST for template selection, edit, check/confirm)
  - showEmailBanner on detail page after sending email
  - Activity log integration for sent emails
  - Deprecated contact-producer routes
affects: [certificate-details, activity-log]

# Tech tracking
tech-stack:
  added: []
  patterns: [3-step email flow with session state, template pre-population via helper, banner flag pattern]

key-files:
  created: []
  modified:
    - app/routes/v3/certificates-of-compliance.js

key-decisions:
  - "Email flow routes inserted before deprecated contact-producer routes for logical ordering"

patterns-established:
  - "Email flow session keys: coc-email-template, coc-email-subject, coc-email-body, coc-email-orgId — all cleared after send"
  - "Banner flag pattern: coc-just-emailed consumed and deleted on next detail page load"

requirements-completed: [COC-EMAIL-01, COC-EMAIL-02, COC-EMAIL-03, COC-EMAIL-04]

# Metrics
duration: 2min
completed: 2026-03-18
---

# Phase 21 Plan 03: Email Flow Route Handlers Summary

**6 email flow route handlers wired into certificates-of-compliance.js connecting existing templates to working 3-step send flow with activity log integration**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-18T08:48:08Z
- **Completed:** 2026-03-18T08:49:54Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Registered GET/POST handlers for email-organisation (template selection), email-edit (subject/body editing), and email-check (confirm and send)
- Added showEmailBanner logic to detail page GET handler with session flag cleanup
- Sent emails recorded in activity log with type Email, template label, subject, and body
- Contact-producer routes deprecated with comment block, template retained for reference

## Task Commits

Each task was committed atomically:

1. **Task 1: Register email flow route handlers, add showEmailBanner to detail route, deprecate contact-producer routes** - `8e00bc6` (feat)

## Files Created/Modified
- `app/routes/v3/certificates-of-compliance.js` - Added 6 email flow route handlers, showEmailBanner in detail page, deprecated contact-producer routes

## Decisions Made
- Email flow routes placed between add-note and contact-producer sections for logical grouping
- Contact-producer routes commented out rather than deleted, preserving reference code

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Email flow is fully functional end-to-end
- All Phase 21 plans (01, 02, 03) complete
- CoC feature set ready for user testing

---
*Phase: 21-organisation-notes-and-email*
*Completed: 2026-03-18*

## Self-Check: PASSED
