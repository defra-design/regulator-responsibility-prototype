---
phase: 30-risk-flagging-pipeline-at-scheme-scale
plan: 01
subsystem: data
tags: [mock-data, casework, risk-flagging, pepr, json-fixture]

# Dependency graph
requires:
  - phase: 29-scaffold-and-isolation
    provides: casework module isolation discipline (cw- session keys, casework.js scaffold) and the deferral of casework-poc.json to Phase 30
provides:
  - "Self-contained app/data/casework-poc.json — 40-producer scheme dataset with per-process current + prior-year figures"
  - "~75% clean / ~25% flagged split (30 clean / 10 flagged) that the live engine reads to compute the auto-vs-flagged split"
  - "Synchronous chMatch boolean on every approved/delegated person (false = Companies House mismatch) for the new AP signal"
  - "scripts/gen-casework-poc.js — reproducible generator documenting how the fixture was built"
affects: [30-02-engine, 31-dashboard, 32-allocation, 33-queue, 34-auto-approval, 35-e2e-wiring]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Self-contained mock JSON anchored to a fixed demo date (2026-06-10) so timelines, periods and signals stay coherent"
    - "Raw figures only — no signals/severities/case keys/verdicts pre-baked; the engine computes those live (D-03)"
    - "Synchronous chMatch flag encodes the CH mismatch in data rather than calling the async CH client (D-05)"

key-files:
  created:
    - app/data/casework-poc.json
    - scripts/gen-casework-poc.js
  modified: []

key-decisions:
  - "Wrapper shape resolved to { producers: [...] } (the open wrapper decision from the pattern map)"
  - "CH mismatch encoded as a synchronous chMatch boolean per person, not a live async CH call (D-05 / pattern-mapper recommendation)"
  - "Authored via a committed deterministic generator script so the 75/25 split and full signal coverage are reproducible and auditable"
  - "Paired the 'Not met' certificate recipe with a PRN-behind material so the obligation-status story stays coherent"

patterns-established:
  - "Per-producer fixture shape scaled 1 -> 40 from org-single-view-poc.json, carrying org + the five process sections the engine reads by exact key"
  - "Flagged-producer recipes (one per signal type) spread across the minority so every engine signal fires on at least one producer"

requirements-completed: [FLAG-01]

# Metrics
duration: 4min
completed: 2026-06-15
---

# Phase 30 Plan 01: Casework scheme dataset (casework-poc.json) Summary

**Self-contained 40-producer scheme fixture (30 clean / 10 flagged) carrying per-process current + prior-year figures, arranged so the copied signal engine fires all eight signal types live — with the new Companies House mismatch encoded as a synchronous chMatch flag, no verdicts pre-baked.**

## Performance

- **Duration:** 4 min
- **Started:** 2026-06-15T18:50:55Z
- **Completed:** 2026-06-15T18:54:29Z
- **Tasks:** 1
- **Files modified:** 2 (both created)

## Accomplishments
- Created `app/data/casework-poc.json` — 40 producers, every `org.orgId` unique (case-key integrity for `<process>-<orgId>-<period>`), each carrying `org` + the five process sections (`registration`, `packagingData` incl. `compare`, `prnPurchase`, `approvedPersons`, `certificate`) with the exact field names the engine reads.
- Engineered a precise ~75% clean / ~25% flagged split — verified at exactly 30 clean (zero signals) / 10 flagged (≥1 signal) by porting the engine's `buildCompareRows` + `buildSignals` and running them over the data.
- Spread the flagged minority so all eight signal types fire: failed automated file check (red), PRN behind pace (red), sharp YoY movement (red and amber variants), resubmitted after first review (amber), submitted late (amber), prior certificate "Not met" (amber), registration awaiting decision ≥3 months (amber), and the NEW Companies House mismatch (`chMatch: false`, red).
- Encoded the AP/CH mismatch synchronously via a `chMatch` boolean on every person, with a `_note` quoting `person-validator.js` red semantics — no live async CH call, keeping a future request-time engine synchronous.
- Anchored everything to a fixed demo date (2026-06-10) with a pEPR-coherent annual cycle (2024→2025 packaging compare, 2026 compliance year, 2025 certification accepted ~March 2026).
- Added `scripts/gen-casework-poc.js` so the fixture is reproducible and the split/signal coverage is auditable.

## Task Commits

Each task was committed atomically:

1. **Task 1: Generate the ~40-producer casework-poc.json** — `0266d5c` (feat)

**Plan metadata:** (final docs commit below)

## Files Created/Modified
- `app/data/casework-poc.json` — Self-contained scheme dataset: top-level `_note`/`demoDate`/`demoDateLabel`/`currentComplianceYear` + a `producers: [...]` array of 40 entries, each holding raw per-process figures the engine reads.
- `scripts/gen-casework-poc.js` — Deterministic generator that builds the fixture, enforces the 75/25 split, and spreads flagged recipes so every signal type fires.

## Decisions Made
- **Wrapper shape:** `{ producers: [...] }` — resolves the open wrapper decision; the engine iterates this array.
- **CH mismatch model:** synchronous `chMatch` boolean per person (false on the flagged AP) instead of wiring the async CH client into the engine — follows the pattern-mapper's recommended model-only path and the D-05/D-11 isolation steer.
- **Generator script:** authored the fixture via a committed Node script rather than hand-writing 40 producers — guarantees unique orgIds, the exact split, and full signal coverage, and documents the build.
- **Obligation-status coherence:** every "Not met" certificate recipe is paired with a PRN-behind material so the in-year shortfall story matches the certified outcome (CLAUDE.md invariant).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Authored the dataset directly with a committed generator script instead of spawning the `mock-data-builder` sub-agent**
- **Found during:** Task 1 (generate casework-poc.json)
- **Issue:** As the executor I cannot spawn the `mock-data-builder` sub-agent the action names; the deliverable (a domain-valid 40-producer fixture meeting every acceptance criterion) is what matters.
- **Fix:** Built `scripts/gen-casework-poc.js` — a deterministic generator that produces the same artefact the agent would, enforcing the 75/25 split, unique orgIds, the eight signal triggers, and the domain invariants. Verified the output by porting the engine's `buildCompareRows`/`buildSignals` and confirming 30 clean / 10 flagged with all eight signal types firing.
- **Files modified:** scripts/gen-casework-poc.js, app/data/casework-poc.json
- **Verification:** All five acceptance-criteria node checks pass; the `<verify>` command prints "casework-poc.json OK: 40 producers"; domain-invariant checks (obligation-status, persons schema, annual-cycle coherence) all pass.
- **Committed in:** 0266d5c (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** No scope change — the same artefact and acceptance criteria, produced via a script instead of the named sub-agent. The script is a bonus reproducibility asset, not scope creep.

## Issues Encountered
None. The engine reads `data.demoDate` at the top level for the registration-months calculation, so the fixture keeps `demoDate` top-level (the engine will inject it per-producer in plan 02); no per-producer `demoDate` duplication needed.

## Known Stubs
None. The file holds real, internally consistent figures — no placeholder/empty data. The deliberate "do not pre-bake signals/verdicts" omission (D-03) is by design: the engine in plan 02 computes those live. This is documented in the file `_note`, not a stub.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- **Plan 30-02 (engine):** the data substrate is ready. The copied `buildSignals`/`buildCompareRows` can run over `producers[]` as-is; field names match the analog exactly. The engine should inject the top-level `demoDate` into each producer slice (the registration-awaiting signal needs it).
- **CH mismatch** is read via `person.chMatch === false` — no async wiring required.
- **Provisional thresholds** (±20% / 10t floor / 50% PRN pace / 3-month registration cutoff) match the values the data was generated against; if plan 30-02's `THRESHOLDS` config changes them, the split shifts predictably.

## Self-Check: PASSED

- FOUND: app/data/casework-poc.json
- FOUND: scripts/gen-casework-poc.js
- FOUND: .planning/phases/30-risk-flagging-pipeline-at-scheme-scale/30-01-SUMMARY.md
- FOUND commit: 0266d5c

---
*Phase: 30-risk-flagging-pipeline-at-scheme-scale*
*Completed: 2026-06-15*
