---
phase: 11-prn-data-foundation
plan: 01
subsystem: data
tags: [prn, obligations, sla-config, mock-data, rag-calibration]

requires:
  - phase: none
    provides: standalone data foundation
provides:
  - 20 curated org obligation records with prnAcquired tonnages in prn-obligations.json
  - prnBased SLA config section with RAG thresholds in sla-config.json
affects: [11-02, 12-prn-pipeline-dashboard, 13-org-obligations, 14-chase-actions]

tech-stack:
  added: []
  patterns: [prnAcquired per-material tonnage structure, prnBased SLA config section]

key-files:
  created: []
  modified:
    - app/data/prn-obligations.json
    - app/data/sla-config.json

key-decisions:
  - "Selected 10 compliance schemes + 10 large producers for balanced type representation"
  - "Calibrated acquiredTonnes as percentage of obligation to produce exact 8/8/4 red/amber/green distribution"
  - "Used realistic lastUpdated dates spread across 2025 (Feb-Oct) for evidence acquisition timeline"

patterns-established:
  - "prnAcquired object structure: per-material with acquiredTonnes and lastUpdated fields"
  - "prnBased SLA config: obligationYear, deadline (MM-DD), amberGapThreshold, redGapThreshold as decimals"

requirements-completed: [PRN-DATA-01, PRN-DATA-03]

duration: 2min
completed: 2026-03-10
---

# Phase 11 Plan 01: PRN Data Foundation Summary

**20-org PRN obligation dataset with prnAcquired tonnages calibrated for 8 red / 8 amber / 4 green RAG distribution, plus prnBased SLA config thresholds**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-10T12:55:28Z
- **Completed:** 2026-03-10T12:57:48Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Extended sla-config.json with prnBased section containing obligation year, deadline, and RAG gap thresholds
- Restructured prn-obligations.json from 47 to 20 curated orgs with varied material counts (2-6 per org)
- Added prnAcquired tonnages calibrated to produce target RAG distribution at mid-October 2025 reference date
- Removed legacy sections (recyclingObligations, prnsObtained, wasteDisposalFees, summary) for clean data contract
- Mixed RAG states within orgs (e.g., green on one material, red on another)

## Task Commits

Each task was committed atomically:

1. **Task 1: Extend SLA config with prnBased section** - `43a9171` (feat)
2. **Task 2: Prune and restructure prn-obligations.json to 20 orgs with prnAcquired data** - `53b4458` (feat)

## Files Created/Modified
- `app/data/sla-config.json` - Added prnBased section with obligationYear, deadline, amberGapThreshold, redGapThreshold
- `app/data/prn-obligations.json` - Restructured to 20 orgs with prnAcquired tonnages, recyclingTargets preserved

## Decisions Made
- Selected 10 compliance schemes and 10 large producers for balanced type representation across the 20-org dataset
- Calibrated acquiredTonnes values as percentages of obligation tonnages to achieve precise RAG distribution
- Used realistic lastUpdated dates spread across Feb-Oct 2025 to simulate evidence acquired at different times
- Included mixed RAG within orgs (some amber orgs have one green material, some red orgs have one amber material)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- prn-obligations.json ready for Plan 02's RAG calculator module to consume
- sla-config.json prnBased section ready for threshold-driven RAG calculation
- All 20 orgIds verified linked to submissions.json for downstream task generation
- recyclingTargets preserved for obligation tonnage derivation

---
*Phase: 11-prn-data-foundation*
*Completed: 2026-03-10*
