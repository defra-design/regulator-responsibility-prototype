---
phase: 28-case-allocation-and-resource-planning
plan: 03
subsystem: ui
tags: [nunjucks, govuk-table, moj-sortable-table, moj-sub-navigation, allocation]

# Dependency graph
requires:
  - phase: 28-01
    provides: m3-allocation.js route file with enrichCertificates, addAllocationData helpers and GET handlers for certificates, certificate-details, my-certs
provides:
  - Certificate list variant with Assigned to column showing caseworker name or Unassigned
  - Certificate detail variant with Assigned to summary list row
  - My cases caseworker filtered view with empty state handling
affects: [28-case-allocation-and-resource-planning]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Assigned to column pattern: caseworker name or govuk-hint Unassigned fallback"
    - "Sub-navigation across allocation views: overview, certificates, my cases"

key-files:
  created:
    - app/views/v3/m3/allocation/certificates.njk
    - app/views/v3/m3/allocation/certificate-details.njk
    - app/views/v3/m3/allocation/my-certs.njk
  modified: []

key-decisions:
  - "Reused MVP accept/cancel action routes — redirects go to MVP detail page, acceptable for prototype"
  - "Added Assigned to as last row in summary list using push pattern for dynamic row building"

patterns-established:
  - "Assigned to column: allocatedToName with Unassigned hint fallback"
  - "Sub-navigation shared across m3 allocation views with moj-sub-navigation"

requirements-completed: [D-11, D-13]

# Metrics
duration: 15min
completed: 2026-04-01
---

# Phase 28 Plan 03: Allocation Views Summary

**Certificate list with Assigned to column, detail page with Assigned to summary row, and My cases caseworker workqueue with MoJ sortable tables and sub-navigation**

## Performance

- **Duration:** 15 min
- **Started:** 2026-04-01T20:26:22Z
- **Completed:** 2026-04-01T20:41:39Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Certificate list variant with Assigned to column across all 4 tabs (submitted, not-submitted, accepted, cancelled) and search results
- Certificate detail variant with Assigned to row in organisation summary list, using dynamic push pattern for row ordering
- My cases page showing filtered view of certs allocated to current caseworker with empty state handling and sortable table

## Task Commits

Each task was committed atomically:

1. **Task 1: Create certificates list variant with Assigned to column** - `6b074f7` (feat)
2. **Task 2: Create certificate detail variant and My certs caseworker view** - `bf30022` (feat)

## Files Created/Modified
- `app/views/v3/m3/allocation/certificates.njk` - Certificate list with Assigned to column, sub-navigation, search, and 4-tab structure
- `app/views/v3/m3/allocation/certificate-details.njk` - Certificate detail with Assigned to summary row, declaration, materials, action buttons
- `app/views/v3/m3/allocation/my-certs.njk` - Caseworker filtered view with obligation/status tags and empty state

## Decisions Made
- Reused MVP accept/cancel action routes for prototype simplicity — redirects go to MVP detail page after action, which is acceptable for demonstration purposes
- Added Assigned to as the last row in the summary list to maintain visual hierarchy with task/obligation status rows first

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All three allocation view templates are complete and connected via sub-navigation
- Routes in m3-allocation.js (from plan 28-01) serve all required data to these templates
- Ready for user testing of the full allocation workflow: overview -> distribute -> certificates with assigned to -> my cases

---
*Phase: 28-case-allocation-and-resource-planning*
*Completed: 2026-04-01*
