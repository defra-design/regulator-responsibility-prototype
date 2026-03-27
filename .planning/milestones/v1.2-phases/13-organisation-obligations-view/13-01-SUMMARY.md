---
phase: 13-organisation-obligations-view
plan: 01
subsystem: data
tags: [prn, obligations, rag-calculator, data-model]

# Dependency graph
requires:
  - phase: 11-prn-data-foundation
    provides: PRN obligations JSON structure and RAG calculator
  - phase: 12-pipeline-integration-and-dashboard
    provides: Dashboard PRN section using getOrgObligationsList
provides:
  - Split PRN data model with awaitingTonnes + acceptedTonnes per material
  - Enriched getOrgObligations return shape with outstanding, formatted fields
  - Alphabetically sorted materials in obligation results
affects: [13-02, 14-chase-actions]

# Tech tracking
tech-stack:
  added: []
  patterns: [awaiting-accepted-split, formatted-tonnage-strings, backward-compatible-field-alias]

key-files:
  created: []
  modified:
    - app/data/prn-obligations.json
    - app/lib/prn-obligations.js

key-decisions:
  - "RAG calculation uses acceptedTonnes only (not awaiting+accepted) - awaiting PRNs are unconfirmed"
  - "Backward-compatible acquiredTonnes alias retained in return objects to prevent consumer breakage"
  - "formatNumber helper uses toLocaleString en-GB for thousands separators"

patterns-established:
  - "Awaiting/accepted split: awaitingTonnes for purchased-but-unconfirmed, acceptedTonnes for confirmed PRNs"
  - "Formatted string convention: fieldFormatted suffix (e.g. obligationFormatted) for template-ready values"

requirements-completed: [PRN-ORG-01, PRN-ORG-02]

# Metrics
duration: 3min
completed: 2026-03-16
---

# Phase 13 Plan 01: Data Model Split Summary

**Split PRN acquiredTonnes into awaitingTonnes + acceptedTonnes across 20 orgs with enriched RAG calculator returning formatted outstanding/accepted fields**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-16T15:08:23Z
- **Completed:** 2026-03-16T15:11:12Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- All 20 organisations updated with status-appropriate awaiting/accepted split (GREEN: high accepted; AMBER: 60-70% accepted; RED: low accepted)
- RAG calculator now uses only acceptedTonnes for status determination, reflecting that unconfirmed PRNs should not count toward compliance
- getOrgObligations returns enriched per-material objects with outstandingTonnes and formatted string versions for direct template use
- Materials sorted alphabetically by label for consistent display order

## Task Commits

Each task was committed atomically:

1. **Task 1: Split data model and update all 20 orgs in prn-obligations.json** - `85c92e9` (feat)
2. **Task 2: Update prn-obligations.js to use new data fields and enrich return shape** - `40c879c` (feat)

## Files Created/Modified
- `app/data/prn-obligations.json` - Replaced acquiredTonnes with awaitingTonnes + acceptedTonnes for all 20 orgs
- `app/lib/prn-obligations.js` - Updated RAG calculator, enriched return shape, added formatNumber helper, alphabetical sort

## Decisions Made
- RAG calculation uses acceptedTonnes only (not awaiting + accepted combined) because awaiting PRNs are purchased but unconfirmed by regulators
- Retained backward-compatible `acquiredTonnes` field (aliased to `acceptedTonnes`) in return objects so existing dashboard consumers do not break
- Used `toLocaleString('en-GB')` for number formatting to ensure proper thousands separators

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Data contract is ready for 13-02 (template plan) to render the organisation obligations view
- All enriched fields (awaitingTonnes, acceptedTonnes, outstandingTonnes, formatted versions) available for template consumption
- Dashboard PRN section continues to function with backward-compatible field aliases

---
*Phase: 13-organisation-obligations-view*
*Completed: 2026-03-16*
