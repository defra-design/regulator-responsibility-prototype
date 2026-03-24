---
phase: 23-certificate-list-and-detail-pages
plan: 02
subsystem: v3-mvp-coc
tags: [certificate-detail, summary-list, declaration, materials-table, inset-text]
dependency_graph:
  requires: [mvp-coc-routes, certificate-list-page]
  provides: [certificate-detail-page, materials-table-include]
  affects: [v3-mvp-coc-actions]
tech_stack:
  added: []
  patterns: [single-scrollable-detail-page, materials-include-without-heading, doc-type-switching]
key_files:
  created:
    - app/views/v3/mvp/coc/certificate-details.njk
    - app/views/v3/mvp/coc/includes/detail-materials.njk
  modified: []
decisions:
  - "Removed h2 from materials include so parent template controls all section headings consistently"
  - "Used govukInsetText for declaration statement per UI-SPEC Claude discretion note"
metrics:
  duration: 3min
  completed: "2026-03-24T11:35:00Z"
requirements-completed: [DETAIL-01, DETAIL-02, DETAIL-03, DETAIL-04]
---

# Phase 23 Plan 02: Certificate detail page Summary

Certificate detail page as single scrollable view with summary lists, approved person section, met/not-met declaration via govukInsetText, and per-material obligations table with tonnage formatting and bold totals row.

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-24T11:32:48Z
- **Completed:** 2026-03-24T11:35:00Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- Certificate info summary list with obligation and review status tags
- Approved person section with signer details and contact info (email, phone)
- Declaration section using govukInsetText with met/not-met conditional phrasing
- Per-material obligations table with numComma-formatted tonnage, status tags, and bold totals row

## Task Commits

Each task was committed atomically:

1. **Task 1: Create materials table include** - `650425c` (feat)
2. **Task 2: Create certificate detail page template** - `c67bb40` (feat)

## Files Created/Modified

- `app/views/v3/mvp/coc/includes/detail-materials.njk` - Per-material obligation breakdown table with tonnage columns, status tags, and bold totals row
- `app/views/v3/mvp/coc/certificate-details.njk` - Single scrollable detail page with certificate info, approved person, declaration, and materials sections

## Requirements Delivered

| Requirement | Description | Status |
|-------------|-------------|--------|
| DETAIL-01 | Declaration of compliance visible with met/not-met phrasing | Done |
| DETAIL-02 | Contact details shown (email, phone) | Done |
| DETAIL-03 | Approved person who signed (name, role, signed date) | Done |
| DETAIL-04 | Per-material obligation breakdown displayed | Done |

## Decisions Made

- Removed h2 heading from materials include file so parent template controls all section headings consistently (D-09)
- Used govukInsetText for declaration statement per UI-SPEC allowing Claude discretion on this component choice

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None. Both files are fully functional with data provided by the route handler from Plan 01.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Detail page complete and linked from list page organisation names
- Ready for Phase 24 action buttons (accept, cancel, contact, add note)

---
*Phase: 23-certificate-list-and-detail-pages*
*Completed: 2026-03-24*
