---
phase: 21-organisation-notes-and-email
plan: 02
subsystem: ui
tags: [nunjucks, express, email-templates, govuk-frontend, activity-log]

# Dependency graph
requires:
  - phase: 21-01
    provides: Activity log, sub-navigation, seed data, note flow
provides:
  - 3-step email organisation flow (select template, edit content, check/confirm)
  - Email template content helper with 4 template types
  - Activity log recording for sent emails
  - Email success banner on detail page
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns: [multi-step form flow with session state, template pre-population]

key-files:
  created:
    - app/views/v3/certificates-of-compliance/email-organisation.njk
    - app/views/v3/certificates-of-compliance/email-edit.njk
    - app/views/v3/certificates-of-compliance/email-check.njk
  modified:
    - app/routes/v3/certificates-of-compliance.js
    - app/views/v3/certificates-of-compliance/certificate-details.njk

key-decisions:
  - "Contact-producer routes deprecated (commented out) rather than deleted, template retained for reference"
  - "Email templates use getEmailTemplateContent helper with cert and currentUser context for personalisation"

patterns-established:
  - "Multi-step email flow: session stores template choice, subject, body across 3 pages with cleanup on send"
  - "Template pre-population: helper function generates default content, regulator edits before sending"

requirements-completed: [COC-EMAIL-01, COC-EMAIL-02, COC-EMAIL-03, COC-EMAIL-04]

# Metrics
duration: 3min
completed: 2026-03-18
---

# Phase 21 Plan 02: Email Organisation Flow Summary

**3-step email flow with 4 pre-populated templates (guidance, reminder, query, warning), validation, and activity log recording**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-18T08:27:24Z
- **Completed:** 2026-03-18T08:30:09Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- 3-step email flow: template selection, edit content with pre-populated subject/body, check-your-email summary with change links
- 4 email templates with contextual default content (guidance, reminder, query, warning)
- Sent emails recorded in activity log with type Email, template name, and subject
- Contact-producer routes deprecated and replaced by structured email flow

## Task Commits

Each task was committed atomically:

1. **Task 1: Email template helper, route handlers, and contact-producer deprecation** - `d76db28` (feat)
2. **Task 2: Email flow templates** - `189c340` (feat)

## Files Created/Modified
- `app/routes/v3/certificates-of-compliance.js` - getEmailTemplateContent helper, 6 email route handlers (GET/POST for 3 steps), email banner flag, contact-producer routes commented out
- `app/views/v3/certificates-of-compliance/email-organisation.njk` - Step 1: template selection with 4 radios and hint text
- `app/views/v3/certificates-of-compliance/email-edit.njk` - Step 2: editable subject input and character count body textarea
- `app/views/v3/certificates-of-compliance/email-check.njk` - Step 3: summary list with change links and Send email button
- `app/views/v3/certificates-of-compliance/certificate-details.njk` - Email sent success banner

## Decisions Made
- Contact-producer routes commented out rather than deleted to retain reference material
- Email templates use a helper function that takes cert and currentUser for personalised default content
- Session data cleared after sending to prevent stale state on re-entry

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 21 complete - all notes and email features delivered
- Email flow integrates with activity log from Plan 01
- Detail page shows comprehensive audit trail of all communications

## Self-Check: PASSED

All 5 files verified present. Both task commits (d76db28, 189c340) verified in git log.

---
*Phase: 21-organisation-notes-and-email*
*Completed: 2026-03-18*
