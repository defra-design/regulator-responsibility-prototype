---
phase: 21-organisation-notes-and-email
plan: 01
subsystem: ui
tags: [moj-sub-navigation, activity-log, notes, nunjucks, govuk]

# Dependency graph
requires:
  - phase: 19-non-submission-and-activity-log
    provides: Activity log session data structure and include template
  - phase: 20-simple-allocation
    provides: Certificate detail page with allocation display
provides:
  - MoJ sub-navigation on certificate detail page (Materials, Signer, History, Activity)
  - Add note flow with type classification and validation
  - Seed activity log data for realistic first-visit experience
  - Extended activity log with Note and Email entry types
affects: [21-02-email-organisation]

# Tech tracking
tech-stack:
  added: []
  patterns: [moj-sub-navigation section routing via query param, seed data with undefined check]

key-files:
  created:
    - app/views/v3/certificates-of-compliance/add-note.njk
    - app/views/v3/includes/certificates-of-compliance/detail-materials.njk
    - app/views/v3/includes/certificates-of-compliance/detail-signer.njk
    - app/views/v3/includes/certificates-of-compliance/detail-history.njk
  modified:
    - app/views/v3/certificates-of-compliance/certificate-details.njk
    - app/views/v3/includes/certificates-of-compliance/activity-log.njk
    - app/routes/v3/certificates-of-compliance.js
    - app/assets/sass/_v3.scss

key-decisions:
  - "MoJ sub-nav uses manual HTML with --current modifier class (not MoJ macros)"
  - "Seed data uses === undefined check to avoid resetting on revisit"
  - "Note types: Conversation, Query raised, Decision made, Reminder sent"

patterns-established:
  - "Section routing: ?section= query param controls active sub-nav section"
  - "Seed data pattern: buildSeedActivityLog() with === undefined guard"

requirements-completed: [COC-NOTE-01, COC-NOTE-02, COC-NOTE-03]

# Metrics
duration: 4min
completed: 2026-03-18
---

# Phase 21 Plan 01: Notes and Sub-navigation Summary

**MoJ sub-navigation restructure of cert detail page with 4 sections, add-note flow with type radios and validation, and seed activity log data for 5 orgs**

## Performance

- **Duration:** 4 min
- **Started:** 2026-03-18T08:21:19Z
- **Completed:** 2026-03-18T08:24:50Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments
- Restructured certificate detail page from long single-scroll into 4 MoJ sub-navigation sections
- Built add-note flow with type classification (Conversation, Query raised, Decision made, Reminder sent) and validation
- Seeded realistic activity log data for 5 organisations with Note and Email entry types
- Extended activity log include to render Note and Email entries with correct tag colours

## Task Commits

Each task was committed atomically:

1. **Task 1: Restructure detail page with MoJ sub-nav, extract section includes, add SCSS, seed data** - `07a6220` (feat)
2. **Task 2: Add note flow with form page, validation, and activity log integration** - `1b630bf` (feat)

## Files Created/Modified
- `app/views/v3/certificates-of-compliance/certificate-details.njk` - Restructured with MoJ sub-nav and updated action buttons
- `app/views/v3/certificates-of-compliance/add-note.njk` - Single-page add note form with type radios and character count
- `app/views/v3/includes/certificates-of-compliance/detail-materials.njk` - Extracted material obligations section
- `app/views/v3/includes/certificates-of-compliance/detail-signer.njk` - Extracted certificate signer section
- `app/views/v3/includes/certificates-of-compliance/detail-history.njk` - Extracted compliance history section
- `app/views/v3/includes/certificates-of-compliance/activity-log.njk` - Extended with Note and Email entry types
- `app/routes/v3/certificates-of-compliance.js` - Added activeSection, seed data, add-note routes
- `app/assets/sass/_v3.scss` - Added MoJ sub-navigation styles with --current modifier

## Decisions Made
- MoJ sub-nav uses manual HTML (not MoJ macros) since MoJ filters are not registered in Prototype Kit
- Seed data guard uses `=== undefined` (not falsy) to avoid resetting when activity log exists but is empty
- Note types match regulator workflow categories: Conversation, Query raised, Decision made, Reminder sent
- Action buttons updated for all review statuses: Email organisation and Add note always available

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Email organisation flow (21-02) can build on the same activity log structure
- MoJ sub-nav pattern established for reuse in other detail pages

---
*Phase: 21-organisation-notes-and-email*
*Completed: 2026-03-18*
