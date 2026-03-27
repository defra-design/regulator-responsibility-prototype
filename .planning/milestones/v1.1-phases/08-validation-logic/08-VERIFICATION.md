---
phase: 08-validation-logic
verified: 2026-02-27T22:30:00Z
status: passed
score: 10/10 must-haves verified
re_verification: false
---

# Phase 8: Validation Logic Verification Report

**Phase Goal:** Submitted person data can be automatically compared against Companies House officer records, producing match/mismatch/partial-match results despite format differences between the two data sources
**Verified:** 2026-02-27T22:30:00Z
**Status:** PASSED
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

All truths derived from ROADMAP.md Phase 8 Success Criteria (5) and Plan 08-01 must_haves (10).

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Name in "Forename Surname" format matches CH officer name in "SURNAME, Forename" format with titles and suffixes stripped | VERIFIED | `namesMatch('Mr Graham King OBE', 'KING, Graham')` returns true — test passes green |
| 2 | Submitted person roles map to CH equivalents via lookup table | VERIFIED | `mapRole('Director')` → `'director'`, `mapRole('Company Secretary')` → `'secretary'` — 7 mapRole tests pass |
| 3 | Dissolved/inactive company is flagged as a warning distinct from person-level matching | VERIFIED | `buildCompanyStatus` returns `status: 'warning'` for dissolved/liquidation; returned as separate `companyStatus` field on result |
| 4 | Name-match with role mismatch produces amber (partial match) result | VERIFIED | `validatePerson` returns `status: 'amber'` when name matches but role differs — CHVAL-04 test passes |
| 5 | Validation skipped for Admin user and Basic user types | VERIFIED | `validatePerson` returns `status: 'not-checked'` for Admin user and Basic user — CHVAL-05 tests pass |
| 6 | `parseChName('KING, Graham James')` returns `{ forename: 'graham', surname: 'king' }` — middle name ignored | VERIFIED | Test passes green |
| 7 | `parseSubmittedName('Mr Graham King OBE')` returns `{ forename: 'graham', surname: 'king' }` | VERIFIED | Test passes green |
| 8 | `namesMatch('Dr Sarah Lloyd-Jones MBE', 'LLOYD-JONES, Sarah')` returns true — hyphens preserved | VERIFIED | Test passes green |
| 9 | `validateSubmission` returns structured result with `companyStatus`, `personResults` array, and `summary` counts | VERIFIED | Structure confirmed by test and direct inspection of `app/lib/person-validator.js` lines 315–323 |
| 10 | All 50 tests in `tests/lib/person-validator.test.js` pass green | VERIFIED | `npx jest tests/lib/person-validator.test.js` — 50/50 tests pass, 0 failures |

**Score:** 10/10 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `tests/lib/person-validator.test.js` | Unit test scaffold covering CHVAL-01 through CHVAL-05 | VERIFIED | 495 lines, 50 test cases across 7 describe blocks. Committed at `3f81673` |
| `app/lib/person-validator.js` | Pure-function validation module exporting 7 functions | VERIFIED | 337 lines, substantive implementation. Committed at `dd4db38` |

**Artifact substantive check:**
- `tests/lib/person-validator.test.js`: 495 lines (min 120 required) — passes
- `app/lib/person-validator.js`: 337 lines with complete implementation of all 7 functions — no stubs, no placeholders

**Artifact wiring check:**
- `tests/lib/person-validator.test.js` imports `app/lib/person-validator.js` via `require('../../app/lib/person-validator')` at line 19
- All 7 exports destructured and exercised: `parseChName`, `parseSubmittedName`, `namesMatch`, `mapRole`, `buildCompanyStatus`, `validatePerson`, `validateSubmission`
- Jest test runner recognizes the file (`npx jest --listTests` confirms)

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `tests/lib/person-validator.test.js` | `app/lib/person-validator.js` | `require('../../app/lib/person-validator')` | WIRED | Import at line 19, all 7 exports used across 50 tests |
| `app/lib/person-validator.js` | `app/lib/companies-house.js` response shapes | Consumes `profileResult.data` and `officersResult.data` shapes (no import — pure function) | WIRED | `buildCompanyStatus` consumes `profileResult.data.companyStatus` and `profileResult.data.companyName` (lines 172–174); `validateSubmission` extracts `officersResult.data.officers` (line 299) |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| CHVAL-01 | 08-00, 08-01 | System can match submitted person name against CH officer names despite format differences | SATISFIED | `parseChName`, `parseSubmittedName`, `namesMatch` functions implement full normalisation pipeline. 19 tests covering name matching pass green |
| CHVAL-02 | 08-00, 08-01 | System can map submitted person roles to CH officer roles via lookup table | SATISFIED | `mapRole` function with `ROLE_MAP` constant covering 21 role mappings. 7 tests pass green |
| CHVAL-03 | 08-00, 08-01 | System checks whether company is active (not dissolved/liquidated) on CH | SATISFIED | `buildCompanyStatus` checks `companyStatus === 'active'`. 8 tests covering active, dissolved, liquidation, and API failure pass green |
| CHVAL-04 | 08-00, 08-01 | System identifies partial matches where name matches but role differs — flags as amber | SATISFIED | `validatePerson` returns amber with reason text when name matches but role differs or is unmapped. Tests pass green |
| CHVAL-05 | 08-00, 08-01 | Validation only runs for Approved person and Delegated person types | SATISFIED | `validatePerson` checks `person.type` against allowed types — returns not-checked for Admin user and Basic user. Tests pass green |

No orphaned requirements found. REQUIREMENTS.md confirms all 5 CHVAL requirements are assigned to Phase 8 and marked complete.

---

### Anti-Patterns Found

No anti-patterns detected. Scanned `app/lib/person-validator.js` and `tests/lib/person-validator.test.js` for:
- TODO/FIXME/HACK comments — none found
- Stub return patterns (`return {}`, `return []`) — none; the two `return null` occurrences are intentional (mapRole for absent input, findMatchingOfficer for no match — both tested)
- Console.log-only implementations — none found
- Empty handlers — none found

---

### Human Verification Required

None. This phase produces a pure-function JavaScript module with no UI, no external service calls, and no rendering logic. All behaviour is fully verifiable via automated tests, which pass at 50/50.

---

### Gaps Summary

No gaps. Phase goal achieved.

The `person-validator.js` module is a complete, substantive, pure-function implementation. It is imported and fully exercised by the test suite. All 50 tests pass green. All 5 CHVAL requirements are satisfied. The module is ready for Phase 9 route integration.

---

_Verified: 2026-02-27T22:30:00Z_
_Verifier: Claude (gsd-verifier)_
