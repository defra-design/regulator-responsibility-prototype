---
phase: 11-prn-data-foundation
plan: 02
subsystem: lib
tags: [prn, rag-calculator, obligations, tdd, case-management]

requires:
  - phase: 11-01
    provides: 20-org PRN obligation dataset and prnBased SLA config thresholds
provides:
  - calculateMaterialRAG function with time-weighted gap RAG classification
  - getOrgObligations function returning per-material RAG for a given org
  - getObligationSummary function returning red/amber/green org counts
affects: [12-prn-pipeline-dashboard, 13-org-obligations, 14-chase-actions]

tech-stack:
  added: []
  patterns: [time-weighted gap RAG calculation, worst-material org classification, injectable reference date for demos]

key-files:
  created:
    - app/lib/prn-obligations.js
    - tests/lib/prn-obligations.test.js
  modified: []

key-decisions:
  - "Reuse daysBetween from case-management.js rather than reimplementing date arithmetic"
  - "RAG thresholds read from sla-config.json prnBased section, not hardcoded"
  - "Config parameter injectable for testing but defaults to slaConfig.prnBased for production use"
  - "Post-deadline override: any unmet obligation after 31 Jan forces red regardless of gap"

patterns-established:
  - "calculateMaterialRAG pure function pattern: materialData + recyclingTarget + referenceDate + config -> status object"
  - "Worst-material classification: org RAG = worst RAG across all its materials"
  - "Missing prnAcquired treated as 0 acquiredTonnes (graceful degradation)"

requirements-completed: [PRN-DATA-02]

duration: 3min
completed: 2026-03-10
---

# Phase 11 Plan 02: PRN Obligation RAG Calculator Summary

**TDD-built RAG calculator with time-weighted gap classification (green/amber/red), post-deadline override, and per-org worst-material aggregation across 20 organisations**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-10T12:59:48Z
- **Completed:** 2026-03-10T13:02:48Z
- **Tasks:** 2 (TDD RED + GREEN)
- **Files created:** 2

## Accomplishments
- Built calculateMaterialRAG with time-weighted gap: compares elapsed % of obligation year against % of obligation met
- Green (gap <= 10%), Amber (10% < gap <= 25%), Red (gap > 25%) thresholds from sla-config.json
- Post-deadline override forces red for any unmet material after 31 Jan deadline
- Zero-obligation edge case returns green with 0 gap and 100% met
- getOrgObligations iterates only materials present in org's packagingPlacedOnMarket
- getObligationSummary produces 8 red / 8 amber / 4 green matching calibrated dataset
- All 16 unit tests and all 8 verification commands pass
- Full test suite (149 tests across 6 suites) passes with no regressions

## Task Commits

Each task was committed atomically:

1. **Task 1 (RED): Failing tests for RAG calculator** - `7f75365` (test)
2. **Task 2 (GREEN): Implement PRN obligation RAG calculator** - `b177f85` (feat)

## Files Created/Modified
- `app/lib/prn-obligations.js` - RAG calculator module with calculateMaterialRAG, getOrgObligations, getObligationSummary
- `tests/lib/prn-obligations.test.js` - 16 unit tests covering all behaviours and edge cases

## Decisions Made
- Reused daysBetween from case-management.js to avoid reimplementing date arithmetic
- Config parameter is injectable for testing but defaults to slaConfig.prnBased for production convenience
- RAG thresholds read from sla-config.json (0.10 amber, 0.25 red) -- not hardcoded
- Post-deadline override checks referenceDate > deadline and percentageMet < 100

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Corrected test data values for amber and boundary tests**
- **Found during:** Task 2 (GREEN phase)
- **Issue:** Initial test values (350 and 261 acquiredTonnes) produced wrong RAG status due to incorrect expectedPercent estimate (used 79% but actual was 72.66%)
- **Fix:** Adjusted test values to 300 (amber, gap=18.11) and 263 (boundary amber, gap=24.84)
- **Files modified:** tests/lib/prn-obligations.test.js
- **Verification:** All 16 tests pass
- **Committed in:** b177f85 (GREEN phase commit)

---

**Total deviations:** 1 auto-fixed (1 bug in test data)
**Impact on plan:** Test data correction only, no impact on implementation or scope.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- prn-obligations.js module ready for Phase 12 pipeline and dashboard integration
- calculateMaterialRAG can be called with any reference date for demo scenarios
- getObligationSummary ready for dashboard stat cards (red/amber/green counts)
- getOrgObligations ready for org-level obligation detail views
- All 3 exports verified with real 20-org dataset

---
*Phase: 11-prn-data-foundation*
*Completed: 2026-03-10*
