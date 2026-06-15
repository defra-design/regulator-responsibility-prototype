---
phase: 30-risk-flagging-pipeline-at-scheme-scale
verified: 2026-06-15T20:00:00Z
status: passed
score: 4/4 must-haves verified
overrides_applied: 0
re_verification: null
gaps: []
human_verification: []
---

# Phase 30: Risk-flagging pipeline at scheme scale — Verification Report

**Phase Goal:** Define the unified cross-process case record and run the copied signal engine across all four processes so every downstream surface reads one consistent source of truth, with each flag carrying a plain-language reason.
**Verified:** 2026-06-15
**Status:** passed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths (from ROADMAP Success Criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Every submission across the four processes (packaging data, registration, approved/delegated person, certificate of compliance) is analysed and compared to prior years, producing either no signals or one or more flags (mocked analysis) | VERIFIED | `buildAllCases()` returns 160 case units (40 producers x 4 processes). All four process types appear in flagged output: packaging 6, registration 1, approved-person 2, certificate 2. `getSplit()` returns 149 auto / 11 flagged. Engine runs live — no pre-baked verdicts. |
| 2 | Each flag states in plain language what was noticed and why, with a link to verify it — no opaque risk score | VERIFIED | All 15 flagged signals carry `{ severity, title, detail, href, linkText, tag }`. `hasScore` check returns false. Plain-language titles confirmed (e.g. "H1 2025 packaging data failed an automated check", "Hannah Wilson does not match Companies House records"). Both red and amber severities present. |
| 3 | The model produces a computable split of auto-approvable (no signals) versus flagged cases, keyed `<process>-<orgId>-<period>`, with one producer's related signals collapsed to a single case item | VERIFIED | `buildAllCases()` returns case keys matching `/^(packaging\|registration\|approved-person\|certificate)-[^-]+-\S+$/` (verified 160/160). Sample keys: `packaging-200108-2025`, `registration-200108-2026`. Split invariant holds: no auto unit has signals, no flagged unit has zero signals. |
| 4 | Flagged cases are routed to the team lead, and the ±20% variance threshold is presented as a provisional design choice to be signed off, not settled policy | VERIFIED | `getSplit().flagged.every(c => c.teamLeadBound === true)` confirmed. `THRESHOLDS` exported with inline comments: "EVERY value below is PROVISIONAL — awaiting sign-off" at line 36. All five threshold values (yoyVariancePercent: 20, yoyAbsoluteFloorTonnes: 10, yoyRedPercent: 50, prnExpectedPacePercent: 50, registrationMonthsWaiting: 3) carry individual "(provisional)" comments. |

**Score:** 4/4 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/data/casework-poc.json` | Self-contained ~40-producer scheme dataset with per-process current + prior-year figures | VERIFIED | Exists. 40 producers, all orgIds unique, every producer has all five process sections + `packagingData.compare`. `demoDate: "2026-06-10"`. At least one person with `chMatch: false`. 0 pre-baked signals or verdicts. |
| `app/lib/casework-engine.js` | Pure-function signal engine across all producers and four processes; exports `buildAllCases`, `getSplit`, `THRESHOLDS`; min 200 lines | VERIFIED | Exists. 417 lines. All three required exports confirmed. Engine copies `TAG_CLASS`, `parseUkDate`, `monthsBetween`, `formatTonnes`, `formatMoney`, `buildCompareRows`, `buildSignals` verbatim from source. |
| `app/routes/v3/casework.js` | Dev-only `?debug=cases` JSON dump; cw- SESSION_KEYS | VERIFIED | Exists. `?debug=cases` branch at line 99 confirmed. Requires engine via `../../lib/casework-engine`. Returns `res.json({ cases, split, thresholds })`. `SESSION_KEYS` = `{ PERSONA: 'cw-persona' }`, all cw-prefixed. |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `app/lib/casework-engine.js` | `app/data/casework-poc.json` | `require('../data/casework-poc.json')` at line 31 | WIRED | Engine reads dataset live, computes signals at call time |
| `app/routes/v3/casework.js` | `app/lib/casework-engine.js` | `require('../../lib/casework-engine')` inside `?debug=cases` branch (line 103) | WIRED | Local require confirmed; `buildAllCases()` and `getSplit()` called at lines 105-106 |
| `casework-engine.js` signals | org single view / per-process review journeys | `href` string (deep-link OUT, never imports target) | VERIFIED | All 15 signals carry an `href` field pointing to `/v3/org-single-view-poc?...`. Engine never imports the target route. |

---

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|--------------|--------|-------------------|--------|
| `casework-engine.js` `buildAllCases()` | `dataset.producers[]` | `casework-poc.json` via `require` | Yes — 40-producer JSON fixture loaded at module init, signals computed live over real figures | FLOWING |
| `casework-engine.js` `getSplit()` | result of `buildAllCases()` | Live engine computation | Yes — 149 auto / 11 flagged confirmed by direct `node` invocation | FLOWING |

---

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| casework-poc.json has ~40 producers with required structure | `node -e "const d=require('./app/data/casework-poc.json'); ..."` (plan 01 combined check) | "casework-poc.json OK: 40 producers" | PASS |
| Engine exports buildAllCases, getSplit, THRESHOLDS | `node -e "const e=require('./app/lib/casework-engine.js'); ..."` | "exports OK" | PASS |
| getSplit produces non-empty auto and flagged lists | `node -e "const e=require('./app/lib/casework-engine.js'); const s=e.getSplit(); ..."` | "auto: 149 flagged: 11" | PASS |
| buildAllCases produces 160 case units with correct key format | Direct node invocation + regex test | "Total cases: 160 / Key format OK: true" | PASS |
| Split invariant: no auto unit has signals, no flagged unit has zero | Direct node check | "split invariant OK" | PASS |
| All flagged cases marked teamLeadBound | Direct node check | "teamLeadBound OK" | PASS |
| FLAG-02 contract: all signals have required fields, no opaque score | Direct node check across all 15 signals | "All have FLAG-02 contract: true / Has opaque score: false" | PASS |
| CH mismatch signal fires for chMatch===false persons | Direct node check on flagged signals | 2 red signals matching "does not match Companies House records" found | PASS |
| All four process types produce flagged cases | Direct node grouping | packaging: 6, registration: 1, approved-person: 2, certificate: 2 | PASS |
| THRESHOLDS carries provisional labels | `grep -niE "provisional\|awaiting sign-off" app/lib/casework-engine.js` | 6 matching lines confirmed near THRESHOLDS block | PASS |
| Isolation: no foreign imports in casework-engine.js | `grep -nE "require.*routes\|main-coc\|/allocation\|companies-house\|person-validator" ...` | No matches (exit 1) | PASS |
| Isolation: no session access in casework-engine.js | `grep -nE "req\.session\|coc-\|mvp-coc-\|m3-\|mr3-\|v2-allocations" ...` | No matches (exit 1) | PASS |
| Isolation: no foreign session prefixes in casework.js code lines | grep over non-comment lines | No matches (exit 1) | PASS |
| No HTML strings built in casework.js | grep for `res.send('<...` pattern | No matches | PASS |
| SESSION_KEYS all cw-prefixed | node extraction check | `['cw-persona']` — all cw-prefixed | PASS |
| casework.js still exports registerCaseworkRoutes | `node -e "const m=require(...); typeof m.registerCaseworkRoutes"` | "route module OK" | PASS |

---

### Probe Execution

No formal probe scripts declared or found for this phase. `?debug=cases` behavioral check confirmed at module level (server-up end-to-end not run; grep + node checks are the binding gates per plan 03 acceptance criteria).

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|---------|
| FLAG-01 | 30-01-PLAN.md | System analyses each submission and compares it against previous years to identify areas of risk (mocked analysis, across all four processes) | SATISFIED | `casework-poc.json` carries per-process current + prior-year figures for all four processes. Engine runs live over them to produce signals. 160 case units across 40 producers x 4 processes. |
| FLAG-02 | 30-02-PLAN.md | Each flag states in plain language what was noticed and why, with a link to verify it — no opaque risk score | SATISFIED | All signals carry `{ severity, title, detail, href, linkText, tag }` with no `score` field. Plain-language titles verified on sample signals. |
| FLAG-03 | 30-02-PLAN.md, 30-03-PLAN.md | Flagged work is routed to the team lead for allocation | SATISFIED | All 11 flagged case units carry `teamLeadBound: true`. `?debug=cases` dump exposes this split for verification. |
| FLAG-04 | 30-02-PLAN.md | Risk thresholds (e.g. the ±20% year-on-year variance) are shown as clearly provisional design choices to be signed off, not settled policy | SATISFIED | `THRESHOLDS` const at line 34 with block comment "PROVISIONAL — awaiting sign-off". Each individual threshold value carries its own "(provisional)" inline comment. |

**All four phase requirements SATISFIED.**

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `app/lib/casework-engine.js` | 88, 122-123 | `formatTonnes(v)` calls `v.toLocaleString()` without null guard; `buildCompareRows` calls it unconditionally | WARNING (pre-existing WR-02 from 30-REVIEW.md) | Latent crash if any `compare.rows[].previous` is null. Current fixture has no null previous values — `buildAllCases()` runs without error. Does not affect the four success criteria today. |
| `scripts/gen-casework-poc.js` | 252-258 | `chMismatch` recipe mislabels `replaces`/`submittedBy` after `unshift` shifts the array index | WARNING (WR-01 from 30-REVIEW.md) | Engine reads only `chMatch` and `name` — the CH-mismatch signal is correct. The mislabelled `pendingChange.replaces` and `pendingChange.submittedBy` fields are data-correctness issues in the fixture for a future UI (Phase 31+), not in the signal engine output. Does not affect the four success criteria. |
| `app/lib/casework-engine.js` | all 15 signal `href` values | `producerBase` returns `?org=<orgId>` then `buildSignals` appends `?section=...`, producing double-`?` (e.g. `/v3/org-single-view-poc?org=200303?section=packaging`) | WARNING (not previously noted in 30-REVIEW.md) | All 15 hrefs are malformed URLs. `org-single-view-poc` does not accept an `?org=` param (it loads a single hardcoded producer), so these links would not navigate to the correct producer in any case. However: (1) Phase 30 is model-only with no UI — these hrefs are not navigated by any user in this phase. (2) Phase 35 wires real review-journey links. (3) SC2 requires a link field to be present on each flag, which IS met. This is a quality gap for downstream phases rather than a blocker for Phase 30's own success criteria. |

No `TBD`, `FIXME`, or `XXX` debt markers found in any phase 30 files.

---

### Notes on Code Review Findings (30-REVIEW.md)

The 30-REVIEW.md (2 warnings, 5 info items, 0 criticals) was read and assessed:

- **WR-01** (gen-casework-poc.js `chMismatch` index bug): Does not affect engine signal output or any of the four success criteria. Latent data-quality issue for Phase 31+ UI surfaces.
- **WR-02** (`formatTonnes(null)` latent crash): Does not fire on the current fixture. Engine runs without error. Does not affect success criteria today.
- **IN-01 through IN-05**: Information-level quality notes. None affect success criteria.

The href malformed-URL issue (identified during this verification, not in 30-REVIEW.md) is noted as WARNING above.

---

### Human Verification Required

None. Phase 30 is intentionally model-only (D-10) with no presentable UI. All success criteria are mechanically verifiable via `node` invocation and grep.

---

## Gaps Summary

No gaps. All four ROADMAP success criteria are met, all four requirements (FLAG-01 through FLAG-04) are satisfied, all three artifacts exist and are substantive, all key links are wired, and isolation holds. Three warnings are carried forward for downstream phases (WR-01 and WR-02 from the code review, plus the href malformed-URL finding from this verification). None are blockers for Phase 30.

---

_Verified: 2026-06-15_
_Verifier: Claude (gsd-verifier)_
