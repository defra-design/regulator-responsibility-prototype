---
phase: 16-certificate-list-and-filtering
plan: 02
subsystem: ui
tags: [nunjucks, govuk-tabs, moj-sortable-table, filtering, coc]

# Dependency graph
requires:
  - phase: 16-certificate-list-and-filtering
    provides: coc-filtering.js library and route module serving enriched tab data
provides:
  - Main CoC list page with 3 server-driven tabs
  - Per-tab filter panels with correct session key namespaces
  - MOJ sortable tables with obligation/RAG/outcome status tags
affects: [17-certificate-review-page, CoC detail page, CoC actions]

# Tech tracking
tech-stack:
  added: []
  patterns: [server-driven govuk-tabs with manual markup, per-tab filter includes]

key-files:
  created:
    - app/views/v3/certificates-of-compliance/certificates-of-compliance.njk
    - app/views/v3/includes/certificates-of-compliance/filter-review.njk
    - app/views/v3/includes/certificates-of-compliance/filter-tracking.njk
    - app/views/v3/includes/certificates-of-compliance/filter-completed.njk
  modified: []

key-decisions:
  - "Manual govuk-tabs markup for server-driven active tab control via activeTab variable"
  - "data-sort-value spans for severity-based sorting: not-met/red=1, partial/amber=2, met/green=3"

patterns-established:
  - "Server-driven tabs: manual govuk-tabs CSS classes with conditional govuk-tabs__panel--hidden based on route variable"
  - "Per-tab filter includes: each tab gets its own filter .njk file in includes/certificates-of-compliance/"

requirements-completed: [COC-LIST-03, COC-LIST-04, COC-LIST-05]

# Metrics
duration: 3min
completed: 2026-03-17
---

# Phase 16 Plan 02: CoC Template Layer Summary

**Three-tab CoC list page with MOJ sortable tables, per-tab filter panels, and obligation/RAG/outcome status tags**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-17T09:12:25Z
- **Completed:** 2026-03-17T09:16:00Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- Created 3 filter panel includes with tab-specific session keys matching coc-filtering.js
- Built main list page with server-driven govuk-tabs (manual markup) controlling active panel
- MOJ sortable tables with data-sort-value for severity ordering across all 3 tabs
- Review tab shows obligation status tags, materials summary, and turquoise auto-approve indicator
- Tracking tab shows RAG status tags with behind count summary line
- Completed tab shows review outcome tags (Approved/Queried/Cancelled)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create 3 filter include templates** - `eb75ae1` (feat)
2. **Task 2: Create main certificates-of-compliance.njk page** - `44a047c` (feat)

## Files Created/Modified
- `app/views/v3/includes/certificates-of-compliance/filter-review.njk` - Obligation status, submission status, org type, name search filters
- `app/views/v3/includes/certificates-of-compliance/filter-tracking.njk` - RAG status, org type, name search filters
- `app/views/v3/includes/certificates-of-compliance/filter-completed.njk` - Review outcome, name search filters
- `app/views/v3/certificates-of-compliance/certificates-of-compliance.njk` - Main list page with 3 tabs, sortable tables, status tags, empty states

## Decisions Made
- Used manual govuk-tabs markup instead of govukTabs macro to enable server-driven active tab control via activeTab variable from route
- Applied data-sort-value spans for severity-based sorting (not-met/red=1, partial/amber=2, met/green=3) so MOJ sortable table sorts by severity not alphabetically

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- CoC list page fully renders all 3 tabs with data from Plan 01 routes
- Organisation name links point to certificate-details page (Phase 17 target)
- Filter panels connected to session keys used by coc-filtering.js

---
*Phase: 16-certificate-list-and-filtering*
*Completed: 2026-03-17*
