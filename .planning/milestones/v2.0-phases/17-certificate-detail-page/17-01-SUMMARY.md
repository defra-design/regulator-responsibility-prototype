---
phase: 17-certificate-detail-page
plan: 01
subsystem: api
tags: [express, companies-house, session-caching, person-validation]

requires:
  - phase: 15-coc-data-foundation
    provides: "certificates.json data, coc-utils.js utility functions"
  - phase: 08-validation-logic
    provides: "person-validator.js, companies-house.js"
provides:
  - "GET certificate-details route with enriched data for template rendering"
  - "CH validation for certificate signer with session caching"
  - "Signer vs registration approved person comparison"
  - "Realistic acquiredTonnes data in certificates.json"
affects: [17-02-template, 18-certificate-actions]

tech-stack:
  added: []
  patterns: ["async route handler with CH validation", "v3-coc-validation-results session cache"]

key-files:
  created: []
  modified:
    - app/routes/v3/certificates-of-compliance.js
    - app/data/certificates.json

key-decisions:
  - "Signer validated as 'Approved person' type for CH role matching"
  - "Session cache keyed by orgId under v3-coc-validation-results"
  - "Banner session flags pre-wired for Phase 18 actions (approve/query/cancel)"

patterns-established:
  - "Async certificate detail route with try/catch CH validation block"
  - "formatOfficerName helper co-located in CoC routes (copied from v2/dashboard.js)"

requirements-completed: [COC-DET-01, COC-DET-02, COC-DET-05, COC-DET-06]

duration: 3min
completed: 2026-03-17
---

# Phase 17 Plan 01: Certificate Detail Route Summary

**Certificate detail GET route with CH signer validation, session caching, material breakdown, and signer-vs-approved-person comparison**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-17T10:46:59Z
- **Completed:** 2026-03-17T10:49:37Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Adjusted 14 met materials across 8 certificates to realistic 0-5% surplus (was up to 8.3%)
- Added async GET route at /certificates-of-compliance/certificate-details with full data enrichment
- CH validation for signer with session-cached results (v3-coc-validation-results)
- Signer vs registration approved person comparison (signerDiffers flag)

## Task Commits

Each task was committed atomically:

1. **Task 1: Adjust certificates.json acquiredTonnes** - `d8eafdd` (fix)
2. **Task 2: Add GET route handler for certificate-details** - `7e64fd4` (feat)

## Files Created/Modified
- `app/data/certificates.json` - Reduced acquiredTonnes on 14 met materials to 0-5% surplus range
- `app/routes/v3/certificates-of-compliance.js` - Added imports (companies-house, person-validator, submissions), formatOfficerName helper, and async GET certificate-details route

## Decisions Made
- Signer treated as 'Approved person' type for CH validation (maps to director role in CH)
- Session cache at v3-coc-validation-results[orgId] prevents redundant CH API calls per session
- Phase 18 banner flags (coc-just-approved/queried/cancelled) pre-wired and cleared after reading

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Route handler ready, template (17-02) can render all enriched data
- All template variables documented in plan: cert, breakdown, obligationStatus, autoApprove, personResult, validationResult, formattedOfficers, signerDiffers, banner flags

---
*Phase: 17-certificate-detail-page*
*Completed: 2026-03-17*
