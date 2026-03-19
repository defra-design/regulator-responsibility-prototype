---
phase: 20-simple-allocation
plan: 02
subsystem: ui
tags: [govuk, nunjucks, checkboxes, multi-select, allocation, filters]

requires:
  - phase: 20-01
    provides: Allocation data layer, session storage, route handlers, regulators list, justAssigned, assignedTo/assignedToId on tabData
provides:
  - Review tab with checkbox multi-select, action bar, Assigned to column
  - Assigned to filter group in review filter panel
  - Assigned to row in certificate detail header summary list
  - Select-all JS for checkbox toggling
  - Success banner after assignment
affects: []

tech-stack:
  added: []
  patterns:
    - "Manual HTML table for checkbox support (govukTable macro cannot render checkbox cells)"
    - "Inline JS for select-all checkbox behaviour"

key-files:
  created: []
  modified:
    - app/views/v3/certificates-of-compliance/certificates-of-compliance.njk
    - app/views/v3/includes/certificates-of-compliance/filter-review.njk
    - app/views/v3/certificates-of-compliance/certificate-details.njk

key-decisions:
  - "Manual HTML table replaces govukTable for review tab to support checkbox column"
  - "Action bar always visible (not conditional on checkbox selection)"
  - "Assign button uses secondary style, not primary green"

patterns-established:
  - "moj-multi-select__checkbox class for small checkboxes in table cells"
  - "Dynamic filter checkbox items built from regulators array with .push() pattern"

requirements-completed: [COC-ALLOC-01, COC-ALLOC-02]

duration: 1min
completed: 2026-03-17
---

# Phase 20 Plan 02: Allocation UI Summary

**Review tab with checkbox multi-select, action bar with regulator dropdown, Assigned to column and filter, and detail page assignee row**

## Performance

- **Duration:** 1 min
- **Started:** 2026-03-17T19:30:03Z
- **Completed:** 2026-03-17T19:31:22Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Review tab converted from govukTable macro to manual HTML table with checkbox column, action bar, and Assigned to column
- Filter panel extended with dynamic Assigned to checkbox group built from regulators array
- Certificate detail page shows Assigned to row in header summary list with grey Unassigned fallback

## Task Commits

Each task was committed atomically:

1. **Task 1: Convert review tab to manual HTML table with checkboxes, action bar, and Assigned to column** - `1405080` (feat)
2. **Task 2: Add Assigned to filter group and detail page assignee row** - `7771415` (feat)

## Files Created/Modified
- `app/views/v3/certificates-of-compliance/certificates-of-compliance.njk` - Review tab with manual HTML table, checkboxes, action bar, select-all JS, success banner, Assigned to column
- `app/views/v3/includes/certificates-of-compliance/filter-review.njk` - Assigned to filter group with dynamic regulator checkboxes
- `app/views/v3/certificates-of-compliance/certificate-details.njk` - Assigned to row in header summary list

## Decisions Made
- Manual HTML table replaces govukTable for review tab because govukTable macro cannot render checkbox cells
- Action bar is always visible (not conditionally shown on checkbox selection) per UI spec
- Assign button uses secondary style per plan specification

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 20 (Simple Allocation) is complete - all UI and data layer plans delivered
- Review tab supports multi-select assignment with filter and detail page display

---
*Phase: 20-simple-allocation*
*Completed: 2026-03-17*
