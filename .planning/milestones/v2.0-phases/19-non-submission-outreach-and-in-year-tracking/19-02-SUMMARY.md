---
phase: 19-non-submission-outreach-and-in-year-tracking
plan: 02
subsystem: ui
tags: [nunjucks, express, coc, outreach, activity-log, scenario-mode]

# Dependency graph
requires:
  - phase: 19-non-submission-outreach-and-in-year-tracking
    provides: "Tracking tab with submission status tags and contact action links"
provides:
  - "Contact producer form with validation and activity log entry"
  - "Unified activity log replacing separate query/cancel detail sections"
  - "Late submission tags on review tab and detail page"
  - "Scenario mode toggle for late submission user research"
affects: [20-notes-and-email]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Activity log session pattern: coc-activity-log keyed by orgId, entries appended by all action handlers"
    - "Scenario mode toggle: query param activates session flag, converts data at read time"

key-files:
  created:
    - app/views/v3/certificates-of-compliance/contact-producer.njk
    - app/views/v3/includes/certificates-of-compliance/activity-log.njk
  modified:
    - app/routes/v3/certificates-of-compliance.js
    - app/views/v3/certificates-of-compliance/certificate-details.njk
    - app/views/v3/certificates-of-compliance/certificates-of-compliance.njk

key-decisions:
  - "Activity log replaces Phase 18 query/cancel detail sections with unified chronological view"
  - "Contact button available on all cert states (Pending, Queried, Approved, Cancelled, Not submitted)"
  - "Scenario mode converts max 2 non-submitters to Late at read time without modifying JSON"

patterns-established:
  - "Activity log append pattern: all action POST handlers write to shared session key"

requirements-completed: [COC-NSUB-02, COC-NSUB-03, COC-NSUB-04, COC-SCEN-01]

# Metrics
duration: 4min
completed: 2026-03-17
---

# Phase 19 Plan 02: Contact producer, activity log, late tags, and scenario mode Summary

**Contact producer form with validation, unified activity log replacing query/cancel sections, late submission tags on review tab, and scenario mode toggle for user research**

## Performance

- **Duration:** 4 min
- **Started:** 2026-03-17T17:53:01Z
- **Completed:** 2026-03-17T17:56:55Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- Contact producer form with email/phone radio, character count textarea, validation, and inset reminder text
- Unified activity log include rendering all interaction types (Contact, Approved, Queried, Cancelled) in reverse chronological order
- Late submission tags on review tab and detail page header with 3-tier sort (auto-approve first, late last)
- Scenario mode toggle converting non-submitters to late for user research demos

## Task Commits

Each task was committed atomically:

1. **Task 1: Contact producer routes, activity log session, and action POST updates** - `5db7aae` (feat)
2. **Task 2: Contact form template, activity log include, detail page updates, and review tab late tags + scenario banner** - `ef9f9d2` (feat)

## Files Created/Modified
- `app/routes/v3/certificates-of-compliance.js` - Contact GET/POST routes, activity log writes in all action handlers, scenario toggle, late sort
- `app/views/v3/certificates-of-compliance/contact-producer.njk` - Contact form with radio, character count, validation, inset reminder
- `app/views/v3/includes/certificates-of-compliance/activity-log.njk` - Reusable activity log with type-coloured tags
- `app/views/v3/certificates-of-compliance/certificate-details.njk` - Activity log include, contact button, late tag, contact banner
- `app/views/v3/certificates-of-compliance/certificates-of-compliance.njk` - Late tag on review tab, scenario banner

## Decisions Made
- Activity log replaces Phase 18 query/cancel detail sections with unified chronological view
- Contact button available on all cert states so regulators can always record outreach
- Scenario mode converts max 2 non-submitters to Late at read time without modifying source JSON

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All Phase 19 requirements complete (non-submission tracking, outreach, late tags, scenario mode)
- Activity log pattern ready for extension with additional interaction types
- Contact links on tracking tab connect to the new contact form

---
*Phase: 19-non-submission-outreach-and-in-year-tracking*
*Completed: 2026-03-17*
