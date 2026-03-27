---
phase: 11-prn-data-foundation
verified: 2026-03-10T14:00:00Z
status: passed
score: 10/10 must-haves verified
re_verification: false
---

# Phase 11: PRN Data Foundation Verification Report

**Phase Goal:** Establish the data layer and calculation engine for PRN obligation tracking
**Verified:** 2026-03-10
**Status:** passed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | prn-obligations.json contains exactly 20 organisations with varied material counts (2-6 per org) | VERIFIED | 20 orgs confirmed; distribution: {2:3, 3:5, 4:5, 5:4, 6:3} |
| 2 | prnAcquired tonnage data exists per material for every org, calibrated to produce ~8 red, ~8 amber, ~4 green at mid-October 2025 | VERIFIED | getObligationSummary(2025-10-15) returns {red:8, amber:8, green:4, total:20} — exact calibration target met |
| 3 | sla-config.json has a prnBased section with obligation year, deadline, and gap thresholds | VERIFIED | prnBased section present with obligationYear:"2025", deadline:"01-31", amberGapThreshold:0.10, redGapThreshold:0.25 |
| 4 | All 20 orgIds exist in submissions.json | VERIFIED | Cross-reference confirms 0 missing IDs |
| 5 | calculateMaterialRAG returns green when acquiredTonnes meets expected pace within 10% gap | VERIFIED | gap=0 at 600/550 obligation — status:green confirmed |
| 6 | calculateMaterialRAG returns amber when gap is 10–25% | VERIFIED | gap=18.11 at 300 acquired — status:amber confirmed |
| 7 | calculateMaterialRAG returns red when gap exceeds 25% | VERIFIED | gap=54.48 at 100 acquired — status:red confirmed |
| 8 | calculateMaterialRAG returns red for any unmet material after 31 Jan deadline | VERIFIED | referenceDate 2026-02-15 with 500/550 unmet — status:red confirmed |
| 9 | calculateMaterialRAG returns green with 0 gap when obligation tonnes is 0 | VERIFIED | totalTonnes=0 returns green, gap=0, percentageMet=100 |
| 10 | getOrgObligations returns per-material RAG for only the materials present in an org's data | VERIFIED | materials array length matches packagingPlacedOnMarket key count per org |

**Score:** 10/10 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/data/prn-obligations.json` | 20 curated org records with prnAcquired tonnages | VERIFIED | 20 orgs, all have prnAcquired, 2-6 materials per org, legacy sections absent |
| `app/data/sla-config.json` | PRN-based SLA config section | VERIFIED | prnBased section present alongside existing deadlineBased and ageBased sections |
| `app/lib/prn-obligations.js` | RAG calculator with 3 exported functions | VERIFIED | 209 lines, exports calculateMaterialRAG, getOrgObligations, getObligationSummary |
| `tests/lib/prn-obligations.test.js` | Unit test suite | VERIFIED | 240 lines, 16 tests (referenced in summary as all passing) |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|-----|-----|--------|---------|
| `app/data/prn-obligations.json` | `app/data/submissions.json` | orgId field matching | VERIFIED | All 20 orgIds resolve in submissions.json |
| `app/data/sla-config.json` | `app/data/prn-obligations.json` | obligationYear matching recyclingTargets keys | VERIFIED | slaConfig.prnBased.obligationYear "2025" matches recyclingTargets["2025"] |
| `app/lib/prn-obligations.js` | `app/data/sla-config.json` | require('../data/sla-config.json') | VERIFIED | Pattern `require.*sla-config` found at line 13 |
| `app/lib/prn-obligations.js` | `app/data/prn-obligations.json` | require('../data/prn-obligations.json') | VERIFIED | Pattern `require.*prn-obligations` found at line 14 |
| `app/lib/prn-obligations.js` | `app/lib/case-management.js` | import daysBetween helper | VERIFIED | `require('./case-management')` at line 15; `daysBetween` called at lines 80–81 |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| PRN-DATA-01 | 11-01 | Mock obligation data file with per-material tonnages for 15–25 orgs linked by orgId | SATISFIED | prn-obligations.json has 20 orgs, all with packagingPlacedOnMarket tonnages, all linked via orgId to submissions.json |
| PRN-DATA-02 | 11-02 | RAG calculation module using timeline-based algorithm (progress vs expected pace, factoring in days to 31 Jan deadline) | SATISFIED | prn-obligations.js implements time-weighted gap calculation using daysBetween; deadline 31 Jan 2026 parsed from config; all RAG paths verified |
| PRN-DATA-03 | 11-01 | SLA config extension adding prn-evidence deadline and RAG threshold config to sla-config.json | SATISFIED | sla-config.json prnBased section confirmed with deadline "01-31", amberGapThreshold 0.10, redGapThreshold 0.25 |

No orphaned requirements — all three phase-11 IDs claimed in plans are accounted for in REQUIREMENTS.md.

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `app/lib/prn-obligations.js` | 121, 125 | `return null` | Info | Legitimate early-return guards for unknown orgId and missing recyclingTargets — not stubs |

No blockers. No warnings. The two `return null` occurrences are correct defensive guards matching the documented contract (null for unknown org).

---

### Human Verification Required

None. All observable truths are programmatically verifiable via data inspection and module execution. Visual and UI concerns are out of scope for this data-layer phase; those belong to Phases 12–14.

---

## Gaps Summary

No gaps. All must-haves verified. The phase delivered exactly what the goal required:

- A pruned, well-shaped data file (`prn-obligations.json`) with 20 organisations, per-material prnAcquired tonnages, calibrated to produce the target RAG distribution (8/8/4) at the mid-October 2025 reference date
- An extended SLA config (`sla-config.json`) with a prnBased section containing the thresholds and deadline needed by the calculator
- A calculation engine (`prn-obligations.js`) with all three required exports, reading config from sla-config.json (not hardcoded), reusing `daysBetween` from case-management.js, and correctly handling all edge cases

Phases 12–14 have a verified data contract to build against.

---

_Verified: 2026-03-10_
_Verifier: Claude (gsd-verifier)_
