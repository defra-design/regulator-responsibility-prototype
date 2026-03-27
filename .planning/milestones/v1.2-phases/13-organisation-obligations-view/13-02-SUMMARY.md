---
phase: 13-organisation-obligations-view
plan: 02
subsystem: ui
tags: [prn, obligations, progress-bar, rag-status, govuk-table]

# Dependency graph
requires:
  - phase: 13-organisation-obligations-view
    provides: Enriched getOrgObligations with awaiting/accepted split and formatted fields
provides:
  - Dynamic per-material obligation table on organisation page with RAG tags and progress bars
  - Deadline callout showing obligation year, deadline date, days remaining
  - Updated sub-nav label "PRN obligations"
affects: [14-chase-actions]

# Tech tracking
tech-stack:
  added: []
  patterns: [inline-progress-bar, rag-status-tags, deadline-callout]

key-files:
  created: []
  modified:
    - app/routes/v2/dashboard.js
    - app/views/v2/organisation.njk
    - app/assets/sass/_v2.scss

key-decisions:
  - "Progress bar uses pure CSS with no border-radius or transitions per GOV.UK style"
  - "RAG tag labels: Behind (red), At risk (amber), On track (green) matching dashboard pattern"
  - "Entire obligations section hidden for orgs without PRN data rather than showing empty state"

patterns-established:
  - "Inline progress bar: .v2-progress-bar with --fill modifier coloured by RAG status"
  - "Deadline callout: govukInsetText with bold year, formatted date, and computed days remaining"

requirements-completed: [PRN-ORG-01, PRN-ORG-02, PRN-ORG-03]

# Metrics
duration: 2min
completed: 2026-03-16
---

# Phase 13 Plan 02: Organisation Obligations Table Summary

**Dynamic per-material PRN obligation table with RAG tags, inline progress bars, and deadline callout replacing hardcoded obligations section**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-16T15:14:01Z
- **Completed:** 2026-03-16T15:16:08Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Organisation route handler now passes dynamic orgObligations and prnDeadline data to template
- Hardcoded obligations section (scheme approval, reporting deadlines, disposal costs, certification) replaced with dynamic 6-column table
- Each material row shows RAG tag and inline progress bar coloured by status
- Deadline callout displays obligation year, evidence deadline date, and days remaining
- Sub-nav label updated from "Obligations" to "PRN obligations"
- Orgs without PRN data see no obligations content (section hidden entirely)

## Task Commits

Each task was committed atomically:

1. **Task 1: Wire obligation data into organisation route handler and add progress bar CSS** - `57ff1bb` (feat)
2. **Task 2: Replace hardcoded obligations section with dynamic table and update sub-nav** - `164d4f2` (feat)

## Files Created/Modified
- `app/routes/v2/dashboard.js` - Added getOrgObligations import, slaConfig require, obligation data computation, and template variables
- `app/views/v2/organisation.njk` - Replaced 187 lines of static content with 42-line dynamic table; updated sub-nav label
- `app/assets/sass/_v2.scss` - Added v2-progress-bar styles with RAG colour variants

## Decisions Made
- Progress bar uses pure CSS with no border-radius or transitions, following GOV.UK design principles
- RAG tag labels match existing dashboard pattern: Behind (red), At risk (amber), On track (green)
- Entire obligations section hidden for orgs without PRN data rather than showing an empty state message

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Organisation obligations view complete with dynamic data from getOrgObligations
- Ready for Phase 14 chase actions to link from obligation table rows
- Progress bars and RAG tags provide visual context for regulator triage

---
*Phase: 13-organisation-obligations-view*
*Completed: 2026-03-16*
