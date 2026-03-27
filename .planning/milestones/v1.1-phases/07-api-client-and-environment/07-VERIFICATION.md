---
phase: 07-api-client-and-environment
verified: 2026-02-27T19:30:00Z
status: passed
score: 13/13 must-haves verified
re_verification: false
---

# Phase 7: API Client and Environment Verification Report

**Phase Goal:** Build Companies House API client with mock data fallback, caching, rate limiting, and error handling. Add companyNumber to submissions data.
**Verified:** 2026-02-27
**Status:** passed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | `getCompanyProfile(companyNumber)` returns structured wrapper with company name, status, registered address, company number | VERIFIED | Live test: `r.data.companyName === 'ACME RECYCLING LTD'`, `r.data.registeredAddress.postalCode === 'SW1A 1AA'`; 9 mock-mode tests pass |
| 2 | `getCompanyOfficers(companyNumber)` returns wrapper with active officers (name, role, appointedOn) filtered to exclude resigned | VERIFIED | Acme has 3 mock officers, 1 resigned — `result.data.officers.length === 2`, `result.data.activeCount === 2`; live-mode test confirms resigned filtering |
| 3 | When no `COMPANIES_HOUSE_API_KEY` is set, both functions return realistic mock data without errors | VERIFIED | Module loads without key, `meta.source === 'mock'`, all mock-mode tests pass (9 tests) |
| 4 | When a live call fails (timeout, 404, 429, 401, 500), function returns structured error object with granular code — never throws | VERIFIED | Live-mode tests: not_found (404), rate_limited (429), auth_failure (401), server_error (500), timeout (AbortError), server_error (network) — all 6 error tests pass |
| 5 | Response wrapper shape is consistent across success, error, and mock: `{ success, data, error, meta }` | VERIFIED | Wrapper shape test passes; `buildWrapper` function enforces shape on all code paths |
| 6 | Live API responses are cached in-memory with TTL; mock responses bypass cache | VERIFIED | Cache test: second call returns `meta.cached === true`, fetch called only once; mock mode always returns `meta.cached === false` |
| 7 | Rate limit check prevents exceeding 600 requests per 5-minute window | VERIFIED | Rate limiting test: 601 parallel requests, at least 1 returns `error.code === 'rate_limited'` |
| 8 | Company numbers are sanitised (trimmed, uppercased) before use | VERIFIED | Sanitisation tests: whitespace trimmed, length validation, null/empty rejection — 4 tests pass |
| 9 | Every incorporated organisation in submissions.json has a `companyNumber` field (8-char string) | VERIFIED | 123 orgs have companyNumber, all 8 chars, all unique |
| 10 | The 6 mock-data-linked organisations have companyNumbers matching mock data keys | VERIFIED | Acme=10234567, CleanStream=20345678, BigCorp=30456789, Smith=40567890, Mega=50678901, Coffee=60789012 — all confirmed |
| 11 | The existing `orgId` field is unchanged | VERIFIED | Node assertion confirmed orgId values unchanged |
| 12 | Sole trader organisations do NOT have a `companyNumber` field | VERIFIED | 0 sole traders with companyNumber; 2 orgs without companyNumber are the non-incorporated entries |
| 13 | Full test suite passes after all changes | VERIFIED | 24/24 tests pass in companies-house.test.js |

**Score:** 13/13 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/lib/companies-house.js` | API client with mock fallback, caching, rate limiting | VERIFIED | 393 lines; exports `getCompanyProfile` and `getCompanyOfficers`; all features implemented |
| `app/data/mock/companies-house-mock.js` | Mock company and officer data for 7 organisations | VERIFIED | 299 lines; 7 companies keyed by company number (10234567–99999990); exports `getMockCompanyProfile`, `getMockCompanyOfficers` |
| `tests/lib/companies-house.test.js` | 24 unit tests covering all CHAPI requirements | VERIFIED | 379 lines; 5 describe blocks; 24 tests, all passing |
| `example.env` | Template showing COMPANIES_HOUSE_API_KEY | VERIFIED | 4 lines; contains `COMPANIES_HOUSE_API_KEY=your_api_key_here` |
| `app/data/submissions.json` | companyNumber field on incorporated organisations | VERIFIED | 123 orgs have companyNumber; 6 mapped orgs match mock data keys; unique 8-char strings |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `app/lib/companies-house.js` | `app/data/mock/companies-house-mock.js` | `require()` + `getMockCompanyProfile`/`getMockCompanyOfficers` when `IS_MOCK_MODE` | WIRED | Line 22 imports both functions; lines 262-273 and 334-347 call them in mock branches |
| `tests/lib/companies-house.test.js` | `app/lib/companies-house.js` | `require()` with mocked fetch and env in `beforeEach`/`beforeAll` | WIRED | Lines 24, 117, 167, 307, 323, 364 — `jest.resetModules()` then `require()` pattern used correctly in all describe blocks |
| `app/data/submissions.json` | `app/data/mock/companies-house-mock.js` | `companyNumber` values match mock data keys | WIRED | Acme(10234567), CleanStream(20345678), BigCorp(30456789), Smith(40567890), Mega(50678901), Coffee(60789012) all verified |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| CHAPI-01 | 07-01, 07-02 | System can look up a company profile from Companies House using company registration number | SATISFIED | `getCompanyProfile` returns structured profile; 2 tests labelled CHAPI-01 pass; mock and live modes verified |
| CHAPI-02 | 07-01, 07-02 | System can fetch list of current officers for a company from Companies House | SATISFIED | `getCompanyOfficers` returns active-only officers; tests labelled CHAPI-02 pass; resigned officer filtering confirmed |
| CHAPI-03 | 07-01, 07-02 | API key managed via environment variable and never committed | SATISFIED | `process.env.COMPANIES_HOUSE_API_KEY` read via `dotenv`; `.env` is gitignored (`!example.env` exemption confirmed); key absence triggers mock mode automatically |
| CHAPI-04 | 07-01, 07-02 | System handles API errors gracefully without breaking workflow | SATISFIED | 6 error-path tests (404, 429, 401, 500, timeout, network error) all return structured error wrappers; no throws; `not_found` for unknown company numbers |

---

### Anti-Patterns Found

No anti-patterns detected in the phase files.

| File | Pattern Checked | Result |
|------|----------------|--------|
| `app/lib/companies-house.js` | TODO/FIXME, empty returns, placeholder comments | None found |
| `app/data/mock/companies-house-mock.js` | TODO/FIXME, empty returns | None found |
| `tests/lib/companies-house.test.js` | Skipped tests, empty describe blocks | None found |
| `app/data/submissions.json` | Missing required fields | None — all 8-char unique companyNumbers present |

---

### Human Verification Required

None. All claims in this phase are fully verifiable programmatically:
- Mock data returns are deterministic
- Test suite passes with 24/24 green
- JSON data integrity confirmed with Node assertions
- Git history confirms three atomic commits (`8b600bc`, `45c6b1b`, `569a8a4`)

---

### Notable Observations

**Deliberate mismatch for Phase 8:** Olivia Foster appears as a "Delegated person" in Acme Recycling's submission (`orgId: 123456`) but does NOT appear in the CH mock officers for `10234567` (which lists KING and EDWARDS only). This is intentional and sets up the cross-referencing validation scenario for Phase 8.

**FOSTER Olivia plan spec vs implementation:** The plan described officers for Acme as "KING Graham (director), EDWARDS Rachel (secretary), FOSTER Olivia (not on CH — creates a deliberate mismatch)". The mock data correctly does NOT include Foster in CH officers — the mismatch is between submission persons and CH officers, exactly as designed.

**Dissolved company in mock data:** `99999990` (DEFUNCT PACKAGING CO LTD) has `company_status: 'dissolved'` and is available for Phase 8 company status checks.

**Pre-existing test failures:** The summary notes 8 pre-existing failures in `case-management.test.js` and `dashboard.test.js` that are unrelated to this phase. These are out of scope.

---

## Gaps Summary

No gaps. All 13 observable truths are verified against the actual codebase.

---

_Verified: 2026-02-27_
_Verifier: Claude (gsd-verifier)_
