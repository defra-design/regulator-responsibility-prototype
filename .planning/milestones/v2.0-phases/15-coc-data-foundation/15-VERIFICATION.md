---
phase: 15-coc-data-foundation
verified: 2026-03-16T22:05:00Z
status: passed
score: 10/10 must-haves verified
re_verification: false
---

# Phase 15: CoC Data Foundation — Verification Report

**Phase Goal:** Realistic mock certificate data exists to support all downstream CoC features, with the two-status model, per-material obligations, and historical records
**Verified:** 2026-03-16T22:05:00Z
**Status:** passed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | certificates.json contains 20-30 organisations with per-material obligation data | VERIFIED | 25 orgs confirmed via node; all have `materials` object with obligationTonnes + acquiredTonnes per material key |
| 2 | Each org has submissionStatus (Submitted/Not submitted/Late) and reviewStatus (Pending/Approved/Queried/Cancelled) as independent fields | VERIFIED | All 3 submission statuses and all 4 review statuses confirmed present; every org has both fields; independence verified (non-Pending review statuses co-exist with any submission status) |
| 3 | Data includes all edge cases: auto-approve candidates, partial, not met, late, non-submission, near-miss, already reviewed | VERIFIED | 5 auto-approve (met+Pending+Submitted), 5 partial, 3 not-met, 2 near-miss (shortfalls 2.3–4.0%), 3 late, 4 non-submission, 3 already reviewed confirmed by inspection |
| 4 | Orgs with history have a lightweight history array with year, outcome, dateReviewed, reviewerName | VERIFIED | 21 orgs have history entries for 2023; all history records contain all 4 required fields; confirmed structurally correct |
| 5 | 5-8 orgIds overlap with submissions.json for downstream CH validation | VERIFIED | All 6 planned overlap orgIds present (123456, 131415, 606162, 727374, 424344, 787980); orgName matches submissions.json exactly for each |
| 6 | getObligationStatus() returns 'met', 'not-met', or 'partial' correctly | VERIFIED | All 3 return values confirmed; empty materials returns 'not-met'; exact equality (acquiredTonnes === obligationTonnes) returns 'met'; 19 Jest tests pass |
| 7 | getObligationStatus() returns 'not-met' when all materials have acquiredTonnes < obligationTonnes | VERIFIED | Tested with synthetic data and real cert records; distribution across 21 submitted certs: 6 met, 6 not-met, 9 partial |
| 8 | getObligationStatus() returns 'partial' when some materials are met and some are not | VERIFIED | Confirmed via tests and against real data |
| 9 | isAutoApproveCandidate() returns true only when obligation met AND reviewStatus Pending AND submissionStatus Submitted | VERIFIED | 5 auto-approve candidates identified; late submissions excluded; already-reviewed excluded; partial/not-met excluded; 6 Jest tests pass |
| 10 | getMaterialBreakdown() returns per-material status with shortfall/surplus calculated, sorted alphabetically | VERIFIED | Returns array with all 7 required fields (materialKey, materialLabel, obligationTonnes, acquiredTonnes, status, shortfall, surplus); alphabetical sort confirmed; 7 Jest tests pass |

**Score:** 10/10 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/data/certificates.json` | Mock certificate of compliance data for 25 organisations | VERIFIED | 25 organisations, all required fields present, no parse errors; committed `552b5b6` |
| `app/lib/coc-utils.js` | Obligation status calculator and material breakdown utilities | VERIFIED | Exports `getObligationStatus`, `isAutoApproveCandidate`, `getMaterialBreakdown`; pure functions, no internal data imports; committed `905a3dd` |
| `tests/lib/coc-utils.test.js` | Jest test suite for coc-utils | VERIFIED | 19 tests covering all functions and edge cases; all pass |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `app/data/certificates.json` | `app/data/submissions.json` | shared orgId values | WIRED | 6 overlapping orgIds (123456, 131415, 606162, 727374, 424344, 787980); orgName matches exactly in both files |
| `app/lib/coc-utils.js` | `app/data/certificates.json` | consumes materials object shape | WIRED | Function signatures match the materials object shape in certificates.json; getMaterialBreakdown verified against real cert data successfully |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| COC-DATA-01 | 15-01 | Mock certificate data exists for 20-30 organisations with per-material obligation breakdown across 6 material types, linked by orgId | SATISFIED | 25 orgs in certificates.json; all 6 material keys used (paper, glass, aluminium, steel, plastic, wood); keyed by orgId |
| COC-DATA-02 | 15-02 | Each org has submission status (submitted/not submitted/late) and obligation status (met/not met/partial) stored independently as two separate fields | SATISFIED | Two independent fields confirmed: `submissionStatus` (stored) + obligation status derived at read time by `getObligationStatus()` in coc-utils.js, never collapsed into one field |
| COC-DATA-03 | 15-01 | Mock data includes realistic edge cases: fully met (auto-approve candidates), partially met, not met, late submission, non-submission, near-miss organisations | SATISFIED | All 7 case buckets present with correct counts and data characteristics |
| COC-DATA-04 | 15-01 | Historical certificate data exists for previous compliance years per organisation | SATISFIED | 21 orgs have 2023 history entries with year, outcome, dateReviewed, reviewerName |

No orphaned requirements — all 4 COC-DATA-* IDs are accounted for in plan frontmatter and confirmed implemented.

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | None found | — | — |

Scanned `app/data/certificates.json` and `app/lib/coc-utils.js` for: TODO/FIXME comments, empty implementations, placeholder returns, console.log-only handlers. None found.

---

### Human Verification Required

None. All phase 15 deliverables are data files and pure utility functions with no UI or real-time behaviour — fully verifiable programmatically.

---

### Gaps Summary

No gaps. All 10 observable truths are verified, both artifacts exist and are substantive, the key links are wired, and all 4 requirements are satisfied.

**Data distribution confirmed:**

- Submitted orgs: 18 (5 auto-approve, 5 partial, 3 not-met, 2 near-miss, 3 already-reviewed)
- Late orgs: 3 (dates 3 Feb–28 Feb 2025, correctly after the 31 Jan deadline)
- Non-submission orgs: 4 (signer null, all acquiredTonnes 0, obligationTonnes populated)
- Orgs with 2023 history: 21
- OrgId overlaps with submissions.json: 6 (exact name match confirmed)
- Auto-approve candidates: 5 (met + Pending + Submitted only)
- Already reviewed: 3 (one each of Approved, Queried, Cancelled)
- Jest tests: 19/19 passing

Phase 15 goal fully achieved. certificates.json and coc-utils.js are ready for consumption by phases 16–20.

---

_Verified: 2026-03-16T22:05:00Z_
_Verifier: Claude (gsd-verifier)_
