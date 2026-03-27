---
phase: 03-organisation-view
plan: 02
subsystem: ui
tags: [nunjucks, navigation, breadcrumbs, govuk-frontend]

# Dependency graph
requires:
  - phase: 03-organisation-view/03-01
    provides: "Organisation view page, search, groupTasksByOrg utility"
provides:
  - "Context-aware back links on all four detail pages"
  - "Clickable org name links from detail pages to org view"
  - "Complete navigation loop: dashboard <-> org view <-> detail pages"
  - "GOV.UK tabs on organisation view page"
  - "Refined search UI with icon button and bordered container"
affects: [04-task-actions]

# Tech tracking
tech-stack:
  added: []
  patterns: [context-aware-back-links, query-param-navigation-context]

key-files:
  created: []
  modified:
    - app/routes/v2/dashboard.js
    - app/views/v2/registration/details.njk
    - app/views/v2/packaging-data/details.njk
    - app/views/v2/approved-person/details.njk
    - app/views/v2/org-details/details.njk
    - app/views/v2/organisation.njk
    - app/views/v2/dashboard.njk
    - app/assets/sass/_v2.scss

key-decisions:
  - "Detail pages use from=org query param to determine back link destination"
  - "Org name rendered as govuk-link--no-underline for clean heading appearance"
  - "Organisation view converted to GOV.UK tabs for task grouping"
  - "Search UI refined with icon button and bordered container"

patterns-established:
  - "Query param context passing: from=org&orgId=X carries navigation context to detail pages"
  - "Context-aware back links: check from param to decide back link target"

requirements-completed: [ORG-02, ORG-04]

# Metrics
duration: 3min
completed: 2026-02-24
---

# Phase 3 Plan 02: Context-Aware Navigation Summary

**Context-aware back links and clickable org name on all detail pages, completing the dashboard-org-detail navigation loop**

## Performance

- **Duration:** 3 min
- **Started:** 2026-02-24T09:50:00Z
- **Completed:** 2026-02-24T09:57:37Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments
- All four detail page templates updated with context-aware back links (org view or dashboard depending on entry point)
- Organisation name on detail pages rendered as clickable link to org view
- Organisation view page converted to GOV.UK tabs for cleaner task grouping
- Search UI refined with icon button and bordered container styling
- Complete navigation loop verified: dashboard -> search -> org view -> detail -> back

## Task Commits

Each task was committed atomically:

1. **Task 1: Add context-aware navigation to detail page routes and templates** - `338ee91` (feat)
2. **Task 2: Verify complete navigation flow** - `f5f1dab` (feat - included UI refinements requested during checkpoint)

## Files Created/Modified
- `app/routes/v2/dashboard.js` - Added from/fromOrgId query param reading to all detail routes
- `app/views/v2/registration/details.njk` - Context-aware back link and clickable org name
- `app/views/v2/packaging-data/details.njk` - Context-aware back link and clickable org name
- `app/views/v2/approved-person/details.njk` - Context-aware back link and clickable org name
- `app/views/v2/org-details/details.njk` - Context-aware back link and clickable org name
- `app/views/v2/organisation.njk` - Converted to GOV.UK tabs layout
- `app/views/v2/dashboard.njk` - Search UI refinements
- `app/assets/sass/_v2.scss` - Styling for search container and tabs

## Decisions Made
- Detail pages use `from=org` query param to determine back link destination (org view vs dashboard)
- Org name uses `govuk-link--no-underline` and `govuk-link--no-visited-state` for clean heading appearance while remaining clickable
- Organisation view converted from flat grouped list to GOV.UK tabs during user verification (user-requested refinement)
- Search UI enhanced with icon button and bordered container (user-requested refinement)

## Deviations from Plan

### User-Requested Refinements (during checkpoint verification)

**1. [Checkpoint feedback] Search UI refinements**
- **Found during:** Task 2 (checkpoint verification)
- **Issue:** User requested visual improvements to search form
- **Fix:** Added icon button and bordered container styling
- **Files modified:** app/views/v2/dashboard.njk, app/assets/sass/_v2.scss
- **Committed in:** f5f1dab

**2. [Checkpoint feedback] Organisation view tabs**
- **Found during:** Task 2 (checkpoint verification)
- **Issue:** User requested task grouping use GOV.UK tabs instead of flat sections
- **Fix:** Converted organisation page to use govukTabs macro
- **Files modified:** app/views/v2/organisation.njk
- **Committed in:** f5f1dab

---

**Total deviations:** 2 user-requested refinements
**Impact on plan:** Enhancements to planned functionality. No scope creep -- both improvements were within the org view feature area.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 3 complete -- all organisation view requirements delivered
- Navigation loop fully functional: dashboard <-> org view <-> detail pages
- Ready for Phase 4 (Task Actions) which will add grant/refuse/accept/reject actions to detail pages
- Detail pages already have context-aware navigation, so Phase 4 can focus purely on action flows

## Self-Check: PASSED

All files verified present. Both commit hashes (338ee91, f5f1dab) confirmed in git history.

---
*Phase: 03-organisation-view*
*Completed: 2026-02-24*
