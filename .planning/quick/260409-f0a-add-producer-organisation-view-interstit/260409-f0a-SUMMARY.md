---
phase: 260409-f0a
plan: 01
subsystem: ui
tags: [nunjucks, govuk, coc, organisation-view, compliance-history]

requires:
  - phase: mvp-coc
    provides: enrichCertificates, filterBySearch, certificates.json data

provides:
  - Producer organisation interstitial page with search and 7-year compliance history
  - Scheme variant with same pattern for compliance schemes
  - Updated navigation flow: regulator-index -> organisation-view -> certificates

affects: [mvp-coc, certificates-list, regulator-index]

tech-stack:
  added: []
  patterns: [seeded-hash-for-stable-demo-data, interstitial-organisation-view]

key-files:
  created:
    - app/views/v3/certificates-of-compliance/mvp/organisation-view.njk
    - app/views/v3/certificates-of-compliance/mvp/organisation-view--scheme.njk
  modified:
    - app/routes/v3/mvp-coc.js
    - app/views/v3/certificates-of-compliance/mvp/regulator-index.njk
    - app/views/v3/certificates-of-compliance/mvp/certificates--simplified-tabs.njk

key-decisions:
  - "Used seeded hash from orgId+year for stable historical compliance statuses across page loads"
  - "2026 year row links to certificates list filtered by org name search, not orgId query param"

patterns-established:
  - "Seeded hash pattern: use orgId + context string for deterministic demo data generation"
  - "Interstitial pattern: search -> select -> details -> drill-down to existing list pages"

requirements-completed: [ORG-VIEW]

duration: 3min
completed: 2026-04-09
---

# Quick Task 260409-f0a: Add producer organisation view interstitial

**Producer organisation interstitial with search, company details summary, and 7-year compliance history table (2020-2026) linking to certificate lists**

## Performance

- **Duration:** 3 min
- **Started:** 2026-04-09T09:55:18Z
- **Completed:** 2026-04-09T09:58:18Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- Organisation view page with search by name/ID, org details summary list, and 7-year compliance history
- Scheme variant with variant comment block for compliance scheme oversight
- Navigation flow updated: regulator-index -> organisation-view -> certificates -> back to organisation-view
- Historical years (2020-2025) show consistent seeded statuses; 2026 pulls real obligation data

## Task Commits

Each task was committed atomically:

1. **Task 1: Add organisation view routes and historical data generation** - `5d6de7e` (feat)
2. **Task 2: Create organisation view templates and update navigation links** - `80a3a2f` (feat)

## Files Created/Modified
- `app/routes/v3/mvp-coc.js` - 4 new route handlers (2 GET, 2 POST) with historical data generation helpers
- `app/views/v3/certificates-of-compliance/mvp/organisation-view.njk` - Producer search, org details, compliance history
- `app/views/v3/certificates-of-compliance/mvp/organisation-view--scheme.njk` - Scheme variant with comment block
- `app/views/v3/certificates-of-compliance/mvp/regulator-index.njk` - Updated link href to organisation-view
- `app/views/v3/certificates-of-compliance/mvp/certificates--simplified-tabs.njk` - Back link points to organisation-view

## Decisions Made
- Used seeded hash from orgId+year for stable historical compliance statuses (consistent across page loads)
- 2026 year row links to certificates list using org name search rather than a dedicated orgId filter param
- Historical years (2020-2025) are display-only (no links) since no historical certificate data exists

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed Nunjucks template error in search results table**
- **Found during:** Task 2
- **Issue:** Initial implementation used govukTable macro with dynamic row construction using a function pattern that Nunjucks does not support
- **Fix:** Replaced with manual HTML table using govuk-table CSS classes and for loop, matching the pattern used in certificates--simplified-tabs.njk
- **Files modified:** app/views/v3/certificates-of-compliance/mvp/organisation-view.njk
- **Committed in:** 80a3a2f (part of Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Template fix necessary for correct rendering. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Organisation view is a standalone interstitial; future milestones can extend with additional org-level features
- Scheme variant available for compliance scheme oversight demos

---
*Quick Task: 260409-f0a*
*Completed: 2026-04-09*

## Self-Check: PASSED
