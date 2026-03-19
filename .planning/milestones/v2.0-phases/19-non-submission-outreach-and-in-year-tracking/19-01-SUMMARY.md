---
phase: 19-non-submission-outreach-and-in-year-tracking
plan: 01
subsystem: ui
tags: [nunjucks, express, filtering, coc, tracking]

# Dependency graph
requires:
  - phase: 16-portfolio-dashboard
    provides: "Tracking tab with RAG status tags and filter infrastructure"
  - phase: 15-data-foundation
    provides: "certificates.json and prn-obligations.json data sources"
provides:
  - "Merged tracking data source (certificates + PRN obligations)"
  - "Submission status tags replacing RAG tags on tracking tab"
  - "needsAttention helper for priority flagging"
  - "Submission status and priority filter groups"
  - "Contact action link per tracking row"
affects: [19-non-submission-outreach-and-in-year-tracking]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Merged data source pattern: certificates as primary, PRN obligations as enrichment"
    - "Filter value mapping pattern: lowercase checkbox values mapped to display-case data values"

key-files:
  created: []
  modified:
    - app/lib/coc-utils.js
    - app/lib/coc-filtering.js
    - app/routes/v3/certificates-of-compliance.js
    - app/views/v3/certificates-of-compliance/certificates-of-compliance.njk
    - app/views/v3/includes/certificates-of-compliance/filter-tracking.njk

key-decisions:
  - "Certificates.json is primary data source for tracking (not prn-obligations), ensuring all orgs appear"
  - "Submission status replaces RAG tags for tracking tab (non-submission focus)"
  - "needsAttention threshold: <50% acquired AND <3 months to deadline"

patterns-established:
  - "StatusMap pattern for mapping checkbox values to display values in filters"

requirements-completed: [COC-NSUB-01, COC-TRACK-01, COC-TRACK-02]

# Metrics
duration: 3min
completed: 2026-03-17
---

# Phase 19 Plan 01: Non-submission tracking surface Summary

**Tracking tab merged with certificates.json showing submission status tags, needs-attention flags, contact links, and extended filter groups**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-17T17:47:39Z
- **Completed:** 2026-03-17T17:50:43Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- Merged tracking data source using certificates.json as primary with PRN obligation enrichment
- Replaced RAG status tags with submission status tags (Not submitted/Late/Submitted) and needs-attention flag
- Added submission status and priority filter groups to tracking filter panel
- Added contact action link column for outreach

## Task Commits

Each task was committed atomically:

1. **Task 1: Add needsAttention helper and extend tracking filters** - `e6e443c` (feat)
2. **Task 2: Merge tracking data source, update route handler, and update tracking tab template + filters** - `7efb3cb` (feat)

## Files Created/Modified
- `app/lib/coc-utils.js` - Added needsAttention helper function
- `app/lib/coc-filtering.js` - Extended tracking filters with submission status and needs-attention groups
- `app/routes/v3/certificates-of-compliance.js` - Added getTrackingData helper, updated tracking tab to use merged data
- `app/views/v3/certificates-of-compliance/certificates-of-compliance.njk` - Submission status tags, contact links, non-submission count summary
- `app/views/v3/includes/certificates-of-compliance/filter-tracking.njk` - Added submission status and priority filter groups

## Decisions Made
- Certificates.json used as primary data source for tracking tab (ensures all orgs appear even without PRN data)
- Submission status tags replace RAG tags on tracking tab (shifts focus from obligation progress to submission compliance)
- needsAttention uses 50% threshold and 3-month window to 31 Jan 2026 deadline

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Tracking tab now shows submission-focused view with contact links
- Contact producer page (linked from action column) not yet built - expected in subsequent plan
- Filter infrastructure supports all new filter groups

---
*Phase: 19-non-submission-outreach-and-in-year-tracking*
*Completed: 2026-03-17*
