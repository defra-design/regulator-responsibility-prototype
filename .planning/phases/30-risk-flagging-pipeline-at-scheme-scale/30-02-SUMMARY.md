---
phase: 30-risk-flagging-pipeline-at-scheme-scale
plan: 02
subsystem: api
tags: [casework, risk-flagging, signal-engine, pure-functions, pepr, lib]

# Dependency graph
requires:
  - phase: 30-01-data
    provides: "Self-contained app/data/casework-poc.json — 40-producer scheme dataset with per-process current + prior-year figures, synchronous chMatch flag, and a 30 clean / 10 flagged split"
provides:
  - "app/lib/casework-engine.js — pure-function signal engine COPIED from org-single-view-poc.js, generalised across all 40 producers and four processes, run live (no pre-baked verdicts)"
  - "The new red Companies House mismatch signal (D-05) reading chMatch===false synchronously from the data"
  - "buildAllCases() — 160 case units (40 producers × 4 processes) keyed <process>-<orgId>-<period>, signals collapsed to one case item per unit, flagged cases marked teamLeadBound"
  - "getSplit() — deterministic auto-approvable (149) vs flagged (11) partition over the case units"
  - "THRESHOLDS — single provisional, clearly-labelled config the engine reads from (the YoY, PRN-pace and registration-months cutoffs)"
affects: [31-dashboard, 32-allocation, 33-queue, 34-auto-approval, 35-e2e-wiring]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Engine COPIED (TAG_CLASS, parseUkDate, monthsBetween, buildCompareRows, buildSignals) not imported — preserves E2E-03 isolation (D-03/D-11)"
    - "FLAG-02 signal contract { severity, title, detail, href, linkText, tag } preserved verbatim — plain-language reason + verify link, no opaque score (D-07)"
    - "Per-producer slice gets the dataset-level demoDate injected so the copied date-based signals compute as the single-producer engine did (Wave 1 note)"
    - "Each signal stamped with a process token so signals collapse cleanly into <process>-<orgId>-<period> case units"
    - "All thresholds in one provisional config the engine reads from — no inline magic numbers (FLAG-04)"

key-files:
  created:
    - app/lib/casework-engine.js
  modified: []

key-decisions:
  - "Verify-link base deep-links OUT to /v3/org-single-view-poc?org=<orgId> with the existing ?section=... shape — string only, never imports the target route"
  - "Period token convention (D-06): packaging => packaging data year (compare.currentYear); certificate => compliance year; registration => most recent registration year on file; approved-person => current compliance year"
  - "PRN-pace signal assigned to the certificate process (it feeds the CoC obligation story and deep-links to ?section=certificate)"
  - "Every producer always has four case units; a unit with zero signals is auto-approvable, one or more is flagged — split computed live, nothing pre-baked"

patterns-established:
  - "Pure-function casework lib shape mirrors coc-utils.js / prn-obligations.js: header comment + Exports line + data source, require('../data/...'), no session access, module.exports at the foot"
  - "Generalisation layer (buildProducerSignals) wraps the copied single-producer engine and runs it once per producer over the producers[] array"

requirements-completed: [FLAG-01, FLAG-02, FLAG-03, FLAG-04]

# Metrics
duration: 5min
completed: 2026-06-15
---

# Phase 30 Plan 02: Casework signal engine (casework-engine.js) Summary

**Pure-function casework engine that copies the org single view signal engine, runs it live across all 40 producers and four processes, adds the new red Companies House mismatch signal, and builds the cross-process case model + auto-vs-flagged split (149 auto / 11 flagged) keyed `<process>-<orgId>-<period>` with all thresholds in one provisional config.**

## Performance

- **Duration:** 5 min
- **Started:** 2026-06-15T19:00:50Z
- **Completed:** 2026-06-15T19:05:32Z
- **Tasks:** 2
- **Files modified:** 1 (created)

## Accomplishments
- Created `app/lib/casework-engine.js` (417 lines) — copied `TAG_CLASS`, `parseUkDate`, `monthsBetween`, `formatTonnes`/`formatMoney`, `buildCompareRows` and `buildSignals` verbatim from `org-single-view-poc.js` (engine copied, NOT imported — E2E-03 isolation), then generalised the single-producer engine across all 40 producers via `buildProducerSignals`.
- Injected the dataset-level `demoDate` onto each producer slice so the copied date-based signals (submitted late, registration awaiting a decision) compute exactly as the single-producer engine did (Wave 1 note).
- Added the new red Companies House mismatch signal (D-05): iterates `approvedPersons.people` and fires for each person with `chMatch === false`, reading the flag synchronously from the data — the async CH / person-validation clients are never imported or called.
- Preserved the FLAG-02 signal contract verbatim (D-07): every signal carries `{ severity, title, detail, href, linkText, tag }` with plain-language text and a verify link, and no opaque score field.
- Built the genuinely-new Phase 30 logic: `buildAllCases()` produces 160 case units (40 × 4) keyed `<process>-<orgId>-<period>` with each unit's signals collapsed to one case item; `getSplit()` returns the deterministic auto-approvable (149) vs flagged (11) partition; flagged cases are marked `teamLeadBound` (D-08).
- Gathered every threshold into one provisional, clearly-labelled `THRESHOLDS` config (±20% variance, 10-tonne floor, 50% red cutoff, PRN expected pace, 3-month registration cutoff) and refactored the copied engine's inline magic numbers to read from it (FLAG-04).
- Verified all four process types fire flagged cases (packaging 6, certificate 2, registration 1, approved-person 2) and that every signal collapses into the correct unit, with each producer holding at most four cases.

## Task Commits

Each task was committed atomically:

1. **Task 1: Copy the engine into casework-engine.js and generalise it across all producers and four processes** — `ba2dde5` (feat)
2. **Task 2: Build the case model, the auto-vs-flagged split, team-lead routing, and the provisional thresholds config** — `9b2118e` (feat)

**Plan metadata:** (final docs commit below)

## Files Created/Modified
- `app/lib/casework-engine.js` — Pure-function casework signal engine. Loads `casework-poc.json`; copies the org single view engine; generalises it across all producers and four processes; adds the CH-mismatch signal; builds the case model, the auto-vs-flagged split and the provisional `THRESHOLDS` config. Exports `buildAllCases`, `getSplit`, `THRESHOLDS` plus building blocks (`buildSignals`, `buildCompareRows`, `buildProducerSignals`, `periodFor`, `buildCaseItem`, `TAG_CLASS`, `parseUkDate`, `monthsBetween`, `PROCESS`).

## Decisions Made
- **Verify-link base:** signals deep-link OUT to `/v3/org-single-view-poc?org=<orgId>` keeping the existing `?section=...` deep-link shape — a plain string, never importing the target route (D-07/D-11; verify-link target is Claude's Discretion per CONTEXT.md).
- **Period token convention (D-06):** documented in the file — packaging uses the packaging data year (`compare.currentYear`), certificate uses the compliance year, registration uses the most recent registration year on file, approved-person uses the current compliance year.
- **PRN-pace process assignment:** the "behind on PRN purchases" signal is assigned to the `certificate` process (it feeds the CoC obligation story and deep-links to `?section=certificate`), keeping the four-process model coherent.
- **Four units per producer:** every producer always yields four case units; the split is the live partition by zero / non-zero signals — nothing pre-baked (D-03).

## Deviations from Plan

None - plan executed exactly as written.

The plan anticipated that the copied engine's `companies-house.js` / `person-validator.js` filenames would appear in isolation-documentation comments and trip the literal isolation grep gate; the comments were worded to describe the deliberately-NOT-imported clients without the literal `.js` filename tokens, preserving the D-05 rationale while passing the gate. This is a wording choice within the plan's instructions (document the isolation), not a scope deviation.

## Issues Encountered
- The plan's isolation grep pattern (`require\('(\.\./)+routes|...|companies-house|person-validator'`) matches the `companies-house`/`person-validator` alternatives anywhere in the file due to regex alternation precedence, so descriptive comments naming the deliberately-excluded clients initially tripped it. Reworded the comments to refer to "the async Companies House / person-validation lib clients" (no `.js` filename token) — the isolation rationale is fully retained and the gate passes. There are, and were, zero actual imports of those clients.

## Known Stubs
None. The engine computes everything live over the real fixture figures — no placeholder/empty data, no hardcoded verdicts. The "no pre-baked signals" property is by design (D-03): the engine derives signals, cases and the split at call time.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- **Phase 31 (dashboard):** `getSplit()` gives the scheme-wide auto-vs-flagged numbers (149 auto / 11 flagged across 160 units) and `buildAllCases()` gives the flagged, team-lead-bound case list — the single source of truth for the team-lead dashboard. `THRESHOLDS` is exposed so a Phase 31 UI can show/change the provisional values.
- **Phase 32/33 (allocation, queue):** flagged case items carry `orgId`, `orgName`, `process`, `period`, `signals`, `severity` and `teamLeadBound` — enough to allocate and order a cross-process queue.
- **Phase 30 plan 03 (route + dev debug dump):** the lib exposes `buildAllCases` / `getSplit` for the `?debug=cases` JSON dump; a local `require('../../lib/casework-engine')` in the casework route keeps the persona stub path clean.
- **Verify links** deep-link OUT to the org single view POC per producer (string only). Phase 35 (E2E) can wire these to the real review journeys without the lib ever importing them.

## Self-Check: PASSED

- FOUND: app/lib/casework-engine.js
- FOUND commit: ba2dde5
- FOUND commit: 9b2118e

---
*Phase: 30-risk-flagging-pipeline-at-scheme-scale*
*Completed: 2026-06-15*
