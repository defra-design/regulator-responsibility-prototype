---
phase: 15-coc-data-foundation
plan: 01
subsystem: database
tags: [json, mock-data, certificates, epr, obligations]

# Dependency graph
requires:
  - phase: 14-bulk-chase-flow
    provides: Established data patterns (submissions.json, prn-obligations.json)
provides:
  - "certificates.json with 25 organisations spanning all CoC status combinations"
  - "Per-material obligation data for 6 material types"
  - "Historical certificate records (2023) for 21 orgs"
  - "OrgId overlap with submissions.json (6 orgs) for CH validation"
affects: [16-coc-portfolio-dashboard, 17-coc-review-page, 18-coc-actions, 19-coc-non-submission]

# Tech tracking
tech-stack:
  added: []
  patterns: [certificate-data-keyed-by-orgId, two-status-model, point-in-time-obligation-snapshot]

key-files:
  created: [app/data/certificates.json]
  modified: []

key-decisions:
  - "Embedded pre-calculated obligation tonnes directly — no target lookup table needed"
  - "Non-submission orgs include obligationTonnes with acquiredTonnes: 0 to show what was owed"
  - "Near-miss orgs have shortfalls within 2-5% range for realistic query-vs-approve decisions"

patterns-established:
  - "Certificate data keyed by orgId matching prn-obligations.json pattern"
  - "Two independent status fields: submissionStatus + reviewStatus (never collapsed)"
  - "Per-material obligation snapshot with obligationTonnes and acquiredTonnes"
  - "Lightweight history array: year, outcome, dateReviewed, reviewerName"

requirements-completed: [COC-DATA-01, COC-DATA-03, COC-DATA-04]

# Metrics
duration: 2min
completed: 2026-03-16
---

# Phase 15 Plan 01: CoC Data Foundation Summary

**Mock certificate data for 25 organisations with per-material obligations, two-status model, historical records, and edge cases for all downstream CoC phases**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-16T21:36:21Z
- **Completed:** 2026-03-16T21:38:52Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Created certificates.json with 25 organisations covering 7 distinct status buckets
- All 6 material types used with realistic tonnage ranges (10-8000 tonnes)
- 6 orgIds overlap with submissions.json for downstream Companies House validation
- 21 orgs have 2023 historical certificate records with mixed outcomes

## Task Commits

Each task was committed atomically:

1. **Task 1: Create certificates.json with 25 organisations** - `552b5b6` (feat)

## Files Created/Modified
- `app/data/certificates.json` - Mock certificate of compliance data for 25 organisations with per-material obligations, signer info, and history

## Data Distribution

| Bucket | Count | Submission Status | Obligation | Review Status |
|--------|-------|------------------|------------|---------------|
| Auto-approve candidates | 5 | Submitted | Met | Pending |
| Needs review - partial | 5 | Submitted | Partial | Pending |
| Needs review - not met | 3 | Submitted | Not met | Pending |
| Near-miss | 2 | Submitted | Partial (within 5%) | Pending |
| Late submission | 3 | Late | Mixed | Pending |
| Non-submission | 4 | Not submitted | N/A | Pending |
| Already reviewed | 3 | Submitted | Mixed | Approved/Queried/Cancelled |

**Type split:** 10 compliance schemes, 15 direct producers
**Material coverage:** 5 orgs with 2 materials, 8 with 3, 4 with 4, 5 with 5, 3 with all 6

## Decisions Made
- Embedded pre-calculated obligation tonnes directly in each record rather than referencing a 2024 target table (certificate is a point-in-time snapshot)
- Non-submission orgs include obligationTonnes from packaging data with acquiredTonnes: 0, allowing detail pages to show what was owed
- Near-miss shortfalls range from 2.3% to 4.0% for realistic edge cases

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- certificates.json ready for consumption by Phase 16 (portfolio dashboard), Phase 17 (review page), Phase 18 (actions), Phase 19 (non-submission)
- coc-utils.js utility module (obligation status calculator) to be created in a subsequent plan
- OrgId overlap enables Companies House validation integration

---
*Phase: 15-coc-data-foundation*
*Completed: 2026-03-16*
