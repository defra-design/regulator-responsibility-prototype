---
phase: 01-foundation-and-data-layer
verified: 2026-02-23T00:00:00Z
status: passed
score: 4/4 must-haves verified
re_verification: false
---

# Phase 1: Foundation and Data Layer Verification Report

**Phase Goal:** The v2 version exists as an independent scaffold and raw submission data can be transformed into priority-sorted, type-normalised tasks
**Verified:** 2026-02-23
**Status:** PASSED
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths (from Success Criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Running `npm run dev` and navigating to /v2 renders a v2 layout page without affecting v1 | ✓ VERIFIED | `app/routes/v2/index.js` wired via `require("./routes/v2")` in `routes.js`; `app/views/layouts/v2.njk` extends `layouts/main.html`; `app/views/v2/regulator-index.njk` exists and extends v2 layout; `app/config.json` registers v2 at order 0; v1 files are untouched |
| 2 | The case-management utility accepts a submissions array and returns a flat task array with normalised fields (taskType, orgName, orgId, priority, daysWaiting) across all four task types | ✓ VERIFIED | `app/lib/case-management.js` line 311: `function buildTaskList (submissions, now)` — covers registration, packaging-data, approved-person, and org-details; 21/21 Jest tests pass confirming all four task types produce normalised output |
| 3 | Tasks are sorted by urgency tier (overdue first, then approaching SLA, then on track) and within each tier by age descending | ✓ VERIFIED | `sortByUrgency()` function at line 288 uses `TIER_ORDER` map (`overdue=0, approaching=1, on-track=2`) and secondary sort by `b.daysWaiting - a.daysWaiting`; confirmed by two passing sort tests |
| 4 | Each task has a computed colour-coded urgency tier (red/yellow/blue) derived from submission date and configurable SLA thresholds | ✓ VERIFIED | `getDeadlineBasedUrgency()` and `getAgeBasedUrgency()` both read thresholds from `sla-config.json` — no magic numbers in code; `priority` object on every task contains `tier`, `colour`, and `label`; 6 urgency threshold tests pass |

**Score:** 4/4 truths verified

---

### Required Artifacts

#### Plan 01-01 Artifacts (v2 Scaffold)

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/routes/v2/index.js` | v2 router scoped to /v2 | ✓ VERIFIED | Contains `setupRouter("/v2")` at line 2; exports router |
| `app/views/layouts/v2.njk` | v2 layout extending main.html | ✓ VERIFIED | Line 1: `{% extends "layouts/main.html" %}`; sets `bodyClasses = version`; includes version-scoped before-content and footer |
| `app/views/v2/regulator-index.njk` | v2 landing page | ✓ VERIFIED | Line 1: `{% extends "layouts/" ~ version ~ ".njk" %}`; 14 lines total — substantive page with heading and body text |
| `app/views/v2/includes/before-content.njk` | v2 phase banner and back link | ✓ VERIFIED | Contains `govukPhaseBanner` with version tag and `govukBackLink`; no v1-specific changelog modal |
| `app/views/v2/includes/footer.njk` | v2 footer | ✓ VERIFIED | 41 lines of substantive footer HTML with contact details, licence, copyright |
| `app/assets/sass/_v2.scss` | v2-scoped styles | ✓ VERIFIED | Contains `.v2 { }` wrapper at line 2 |

#### Plan 01-02 Artifacts (Case Management Utility)

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/lib/case-management.js` | Pure function task transformation utility | ✓ VERIFIED | 361 lines; exports `buildTaskList` plus 6 helper functions; no side effects; no req/res/session references |
| `app/data/sla-config.json` | Configurable SLA thresholds and deadlines | ✓ VERIFIED | Contains `deadlineBased` (registration, packaging-data with deadlines `["04-01","10-01"]`) and `ageBased` (approved-person, org-details with slaDays=28, yellowPercent=0.75) |
| `tests/lib/case-management.test.js` | Unit tests for all task types, urgency calculations, and sorting | ✓ VERIFIED | 411 lines; 21 tests covering all four task types, both urgency models, sorting (tier order + age within tier), and two edge cases |
| `jest.config.js` | Jest test configuration | ✓ VERIFIED | 6 lines; sets `testEnvironment: 'node'`, `roots: ['<rootDir>/tests']`, `verbose: true` |

---

### Key Link Verification

#### Plan 01-01 Key Links

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `app/routes.js` | `app/routes/v2/index.js` | `require('./routes/v2')` | ✓ WIRED | Line 573 of routes.js: `require("./routes/v2");` |
| `app/views/layouts/v2.njk` | `app/views/v2/includes/before-content.njk` | `include version ~ '/includes/before-content.njk'` | ✓ WIRED | Line 6: `{% include version ~ "/includes/before-content.njk" %}` |
| `app/assets/sass/application.scss` | `app/assets/sass/_v2.scss` | `@import 'v2.scss'` | ✓ WIRED | Line 9: `@import "v2.scss";` |

#### Plan 01-02 Key Links

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `app/lib/case-management.js` | `app/data/sla-config.json` | `require('../data/sla-config.json')` | ✓ WIRED | Line 15: `const slaConfig = require('../data/sla-config.json')` |
| `app/lib/case-management.js` | accepts `loadSubmissions()` output | `function buildTaskList (submissions, now)` | ✓ WIRED | Line 311: `function buildTaskList (submissions, now)` — pure function accepting submissions array |
| `tests/lib/case-management.test.js` | `app/lib/case-management.js` | `require('../../app/lib/case-management')` | ✓ WIRED | Line 1: `const { buildTaskList } = require('../../app/lib/case-management')` |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| FOUND-01 | 01-01-PLAN.md | v2 version scaffold exists with its own routes, views, layout, and SCSS (separate from v1) | ✓ SATISFIED | All 6 scaffold files exist; v2 wired into routes.js, config.json, application.scss; v1 files unmodified |
| FOUND-02 | 01-02-PLAN.md | Priority/SLA calculation utility computes task age and urgency tier from submission dates | ✓ SATISFIED | `getAgeBasedUrgency()` and `getDeadlineBasedUrgency()` both operational; 6 urgency threshold tests pass; thresholds from sla-config.json |
| FOUND-03 | 01-02-PLAN.md | Submission data is transformed into a flat task model with normalised fields across all task types | ✓ SATISFIED | `buildTaskList()` produces flat array with `taskType, orgName, orgId, refNumber, submissionDate, daysWaiting, priority, personName, personId, producerType, typeLabel` for all four task types; confirmed by "all tasks have normalised fields" test |

Note: REQUIREMENTS.md traceability table shows FOUND-02 and FOUND-03 as "Pending" — these should be marked Complete after this verification, matching FOUND-01.

---

### Anti-Patterns Found

| File | Pattern | Severity | Assessment |
|------|---------|----------|------------|
| `app/lib/case-management.js` lines 36, 38 | `return null` in `parseSubmissionDate()` | ℹ️ Info | Legitimate guard clauses for invalid/missing dates — not a stub |
| `app/assets/sass/_v2.scss` | Empty `.v2 { }` body | ℹ️ Info | Intentional placeholder for future styles — v2 layout works with GOV.UK Frontend defaults; no v2-specific overrides needed yet |

No blocker or warning anti-patterns found.

---

### Human Verification Required

The following items cannot be verified programmatically and require manual browser testing:

#### 1. v2 Page Renders Correctly in Browser

**Test:** Run `npm run dev`, navigate to `/v2/regulator-index`
**Expected:** Page renders with GOV.UK layout, green phase banner showing "Prototype: v2", back link visible, heading "Regulator index"
**Why human:** Browser rendering of Nunjucks templates with live GOV.UK Frontend cannot be verified by file inspection

#### 2. v1 Not Regressed

**Test:** Run `npm run dev`, navigate to `/v1/regulator-index`
**Expected:** v1 page renders exactly as before Phase 1 work — no layout changes, no missing includes
**Why human:** Regression requires browser comparison against pre-Phase 1 baseline

#### 3. Index Page Shows v2 as Current Version

**Test:** Run `npm run dev`, navigate to `/` (index page)
**Expected:** v2 appears listed as "Release 18" with description "Case management dashboard prototype." as the top/current version entry
**Why human:** How config.json order values render on the index page depends on runtime template logic that cannot be traced statically

---

### Gaps Summary

No gaps found. All four success criteria are met:

- v2 scaffold is fully independent with its own routes, layout, includes, and SCSS
- `buildTaskList()` accepts a submissions array and returns a flat, normalised task array covering all four task types
- Sorting is implemented correctly: tier order (overdue=0, approaching=1, on-track=2) with daysWaiting descending as tiebreaker
- Colour-coded urgency tiers (red/yellow/blue) are derived from configurable SLA thresholds in sla-config.json, not from hard-coded values
- 21/21 Jest tests pass

Three items are flagged for human verification (browser rendering) but these are confirmatory checks — all automated evidence points to correct implementation.

---

_Verified: 2026-02-23_
_Verifier: Claude (gsd-verifier)_
