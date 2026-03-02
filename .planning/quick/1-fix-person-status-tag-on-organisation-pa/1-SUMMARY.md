---
phase: quick
plan: 1
subsystem: ui
tags: [nunjucks, govuk-tag, status-display]

requires:
  - phase: none
    provides: n/a
provides:
  - Dynamic person-level status tags in approved-person tab
affects: [organisation-page, person-review]

tech-stack:
  added: []
  patterns: [applicationStatus-driven tag rendering with colour map]

key-files:
  created: []
  modified:
    - app/views/v2/organisation.njk

key-decisions:
  - "Unassigned section conditionally uses person status only for approved-person tab"

patterns-established:
  - "Status tag colour map pattern: dict lookup with fallback for unknown statuses"

requirements-completed: [QUICK-1]

duration: 1min
completed: 2026-03-02
---

# Quick Task 1: Fix Person Status Tag on Organisation Page Summary

**Dynamic person applicationStatus tags replace hardcoded "Pending" in approved-person tab with colour-coded status (blue/green/red/yellow)**

## Performance

- **Duration:** 1 min
- **Started:** 2026-03-02T08:30:02Z
- **Completed:** 2026-03-02T08:31:10Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Replaced hardcoded "Pending" tag with dynamic person.applicationStatus lookup in assigned tasks
- Added conditional person status rendering in unassigned tasks table (only for approved-person tab)
- Supported four status values: Pending (blue), Accepted (green), Rejected (red), Queried (yellow)
- Preserved re-submission tag display and left other tabs unchanged

## Task Commits

Each task was committed atomically:

1. **Task 1: Replace hardcoded person status tag with dynamic applicationStatus-driven tag** - `ba3b8f5` (fix)

## Files Created/Modified
- `app/views/v2/organisation.njk` - Dynamic person status tags in approved-person tab (assigned + unassigned sections)

## Decisions Made
- Unassigned section is shared across all tabs, so applied person status conditionally only when `tab.key == 'approved-person'` to avoid affecting registration/packaging-data/org-details tabs

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Person status tags now correctly reflect individual applicationStatus values
- No blockers

---
*Quick task: 1*
*Completed: 2026-03-02*
