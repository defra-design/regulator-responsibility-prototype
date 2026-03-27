---
phase: 04-task-actions
plan: 01
subsystem: ui
tags: [nunjucks, govuk-frontend, detail-pages, action-buttons, summary-list]

# Dependency graph
requires:
  - phase: 03-organisation-view
    provides: "Context-aware back links and clickable org names on detail pages"
  - phase: 02-dashboard
    provides: "Detail page placeholders and route handlers for all four task types"
provides:
  - "Four fully-rendered detail pages with task-type-specific content from raw submission data"
  - "Reusable comments include for all detail pages"
  - "Three-button action group (Approve/Query/Reject) on all detail pages"
  - "Enriched route handlers passing raw submission alongside task object"
affects: [04-02-action-flows]

# Tech tracking
tech-stack:
  added: []
  patterns: ["Raw submission passed alongside task object for detail page rendering", "Reusable comments include shared across all detail pages", "Three-button action group pattern with context-preserving query params"]

key-files:
  created:
    - app/views/v2/includes/comments.njk
  modified:
    - app/routes/v2/dashboard.js
    - app/views/v2/registration/details.njk
    - app/views/v2/packaging-data/details.njk
    - app/views/v2/approved-person/details.njk
    - app/views/v2/org-details/details.njk

key-decisions:
  - "Use submission.date directly (pre-formatted string) rather than formatting task.submissionDate in route handlers"
  - "Person lookup uses p.id (matching submissions.json field) not p.personId"
  - "Comments include uses hardcoded representative text matching v1 approach (no comment data in submissions.json)"

patterns-established:
  - "Detail pages receive both task (lightweight) and submission (raw) objects as separate template variables"
  - "Action button hrefs carry ref, from, and orgId query params for context preservation through action flows"

requirements-completed: [TASK-03]

# Metrics
duration: 2min
completed: 2026-02-24
---

# Phase 4 Plan 1: Full Detail Pages with Action Buttons Summary

**Four v2 detail pages enriched with submission-specific fields, reusable comments section, and Approve/Query/Reject action buttons**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-24T10:59:50Z
- **Completed:** 2026-02-24T11:02:11Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments
- All four detail pages replaced placeholder inset text with full submission-specific content via govukSummaryList
- Created reusable comments.njk include with producer and regulator summary cards
- Added three-button action group (green Approve, grey Query, red Reject) on all detail pages
- Route handlers enriched to pass raw submission (and person for approved-person) alongside task object

## Task Commits

Each task was committed atomically:

1. **Task 1: Enrich detail route handlers to pass raw submission data** - `ac097ef` (feat)
2. **Task 2: Build full detail page templates with action buttons** - `edd648d` (feat)

## Files Created/Modified
- `app/routes/v2/dashboard.js` - All four detail routes now pass submission object to templates
- `app/views/v2/registration/details.njk` - Full registration detail with org type, address, Companies House link, Power BI, submission info
- `app/views/v2/packaging-data/details.njk` - Full packaging data detail with submission period, Power BI
- `app/views/v2/approved-person/details.njk` - Full approved person detail with person contact info, Companies House link
- `app/views/v2/org-details/details.njk` - Full org details with address, Companies House link, Power BI
- `app/views/v2/includes/comments.njk` - Reusable read-only comments section with producer and regulator cards

## Decisions Made
- Used `submission.date` directly (already formatted as "15 Nov 2025" in JSON) rather than formatting `task.submissionDate` Date object in route handlers
- Person lookup in approved-person route uses `p.id` to match submissions.json field naming
- Comments include uses hardcoded representative text matching v1 approach since no comment data exists in submissions.json
- Companies House link rendered as separate `{% set %}` block for cleaner conditional HTML

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Action button hrefs are wired with ref, from, and orgId params ready for 04-02 action flow routes
- All detail pages ready for approve/query/reject flows to be connected

---
*Phase: 04-task-actions*
*Completed: 2026-02-24*
