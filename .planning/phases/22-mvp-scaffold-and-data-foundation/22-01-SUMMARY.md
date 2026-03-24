---
phase: 22-mvp-scaffold-and-data-foundation
plan: 01
subsystem: ui
tags: [nunjucks, express, govuk-prototype-kit, coc, mvp]

requires:
  - phase: 21-organisation-notes-and-email
    provides: v3 route architecture and certificate data model
provides:
  - MVP route module (app/routes/v3/mvp-coc.js) with session namespace
  - MVP view folder (app/views/v3/mvp/coc/)
  - Placeholder certificate list page with obligation enrichment
  - Regulator-index entry point with MVP/exploration separation
affects: [23-mvp-certificate-list, 24-mvp-certificate-detail, 25-mvp-certificate-actions]

tech-stack:
  added: []
  patterns:
    - "MVP session key namespace: all keys prefixed mvp-coc-"
    - "MVP route registration: registerMvpCocRoutes(router) pattern"
    - "MVP view folder: app/views/v3/mvp/coc/"

key-files:
  created:
    - app/routes/v3/mvp-coc.js
    - app/views/v3/mvp/coc/certificates.njk
  modified:
    - app/routes/v3/index.js
    - app/views/v3/regulator-index.njk

key-decisions:
  - "MVP section positioned at top of regulator-index before exploration links"
  - "SESSION_KEYS constant object for centralized session key management"

patterns-established:
  - "MVP namespace: mvp-coc- prefix on all session keys prevents state leakage"
  - "MVP route module exports registerMvpCocRoutes following existing v3 pattern"

requirements-completed: []

duration: 1min
completed: 2026-03-24
---

# Phase 22 Plan 01: MVP scaffold and data foundation Summary

**Isolated MVP route module with session namespace, placeholder certificate list with obligation enrichment, and regulator-index entry point separating MVP from exploration prototypes**

## Performance

- **Duration:** 1 min
- **Started:** 2026-03-24T10:39:06Z
- **Completed:** 2026-03-24T10:40:14Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- Created MVP route module with SESSION_KEYS constants and certificate data loading with obligation enrichment
- Created MVP view folder and placeholder certificate list page showing organisation count
- Added MVP section at top of regulator-index with visible separator from exploration links

## Task Commits

Each task was committed atomically:

1. **Task 1: Create MVP route module and register it** - `8e7caef` (feat)
2. **Task 2: Create MVP view folder, placeholder page, and regulator-index entry point** - `15844e1` (feat)

## Files Created/Modified
- `app/routes/v3/mvp-coc.js` - MVP route module with SESSION_KEYS and certificate list GET handler
- `app/views/v3/mvp/coc/certificates.njk` - Placeholder certificate list page extending v3 layout
- `app/routes/v3/index.js` - Added registerMvpCocRoutes import and registration call
- `app/views/v3/regulator-index.njk` - Added MVP section at top with separator before exploration links

## Decisions Made
- Used SESSION_KEYS constant object for centralized session key management rather than inline strings
- MVP section uses plain headings with no banners or visual MVP distinction (per D-06/D-07)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- MVP scaffold is complete with route module, view folder, and data pipeline
- Subsequent phases (23-25) can build certificate list table, detail pages, and actions on this foundation
- SESSION_KEYS object ready to be extended with filter and tab state keys

---
*Phase: 22-mvp-scaffold-and-data-foundation*
*Completed: 2026-03-24*
