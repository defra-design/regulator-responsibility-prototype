---
phase: 30-risk-flagging-pipeline-at-scheme-scale
plan: 03
subsystem: api
tags: [casework, risk-flagging, debug-dump, route, dev-only, isolation, pepr]

# Dependency graph
requires:
  - phase: 30-02-engine
    provides: "app/lib/casework-engine.js — buildAllCases(), getSplit(), THRESHOLDS run live over the 40-producer scheme dataset"
provides:
  - "app/routes/v3/casework.js — dev-only ?debug=cases JSON dump of the computed case list (160 units) + the auto-vs-flagged split (149 auto / 11 flagged) + the provisional thresholds config"
  - "The model-only verification surface (D-10) proving SC3 (computable split) and FLAG-03 (flagged cases routed to the team lead) before Phase 31 builds the dashboard"
affects: [31-dashboard, 32-allocation, 33-queue, 34-auto-approval, 35-e2e-wiring]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Dev-only debug branch sits AROUND the existing res.render — the param toggles a res.json dump, the bare persona stub render path is unchanged when ?debug=cases is absent (D-10)"
    - "Local require('../../lib/casework-engine') INSIDE the debug branch keeps the bare-stub render path import-free (the only new import is a cw- module)"
    - "res.json of computed data is data, not HTML — no HTML strings built in the route (CLAUDE.md routes-vs-templates)"
    - "cw- SESSION_KEYS stays the single source of truth; no new key added (the dump is stateless, thresholds live in the lib, runtime override deferred)"

key-files:
  created: []
  modified:
    - app/routes/v3/casework.js

key-decisions:
  - "No new cw- SESSION_KEYS added: the ?debug=cases dump writes no session state and the provisional thresholds config lives in the lib (D-09), so the scaffold's single cw-persona key is unchanged; the comment notes Phase 30 added no keys"
  - "Dump payload is { cases, split, thresholds } — thresholds included (optional per plan) so the provisional config is visible alongside the proof it drives"
  - "applyPersonaForJourney still runs before the debug branch so persona context is applied even on the debug request"

patterns-established:
  - "Route-MODIFY pattern: extend SESSION_KEYS only if needed, add the dev-only debug branch around the existing res.render, keep stubs bare, no HTML in routes"

requirements-completed: [FLAG-03]

# Metrics
duration: 2min
completed: 2026-06-15
---

# Phase 30 Plan 03: Casework dev-only debug dump (casework.js) Summary

**A dev-only `?debug=cases` branch on `GET /casework` returns the computed case list (160 units) and the auto-vs-flagged split (149 auto / 11 flagged) plus the provisional thresholds as JSON — proving the Phase 30 computation (SC3 + FLAG-03 team-lead routing) — while the Phase 29 persona stubs stay bare when the param is absent, the engine is accessed only via the casework-engine lib, and full E2E-03 isolation is preserved.**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-06-15T19:09:07Z
- **Completed:** 2026-06-15T19:10:38Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Extended `GET /casework` in `app/routes/v3/casework.js` with a dev-only `?debug=cases` branch placed BEFORE the existing `res.render`: when `req.query.debug === 'cases'`, it locally `require('../../lib/casework-engine')` and returns `res.json({ cases: engine.buildAllCases(), split: engine.getSplit(), thresholds: engine.THRESHOLDS })` (D-10).
- Kept `applyPersonaForJourney(req, view)` running before the branch so persona context is still applied; when `?debug=cases` is absent the route behaves exactly as the Phase 29 scaffold — `res.render(version + '/casework/' + view, ...)` — so the persona stubs stay bare.
- Left `SESSION_KEYS` as `{ PERSONA: 'cw-persona' }` (no new key needed — the dump is stateless and the thresholds config lives in the lib) and updated its comment to note Phase 30 added no new keys.
- Built no HTML strings in the route — the debug dump is `res.json` of computed data (CLAUDE.md routes-vs-templates rule honoured).
- Preserved E2E-03 isolation (D-11): the only new import is the `casework-engine` lib (a cw- module); no `coc-`/`mvp-coc-`/`m3-`/`mr3-`/`v2-allocations` session prefixes and no CoC main / CoC allocation / per-process allocation imports were introduced.

## Task Commits

Each task was committed atomically:

1. **Task 1: Add the dev-only ?debug=cases JSON dump and extend cw- SESSION_KEYS** — `5943bbc` (feat)

**Plan metadata:** (final docs commit below)

## Files Created/Modified
- `app/routes/v3/casework.js` — Added the dev-only `?debug=cases` JSON dump branch to `GET /casework` (local engine require, `res.json` of `cases` + `split` + `thresholds`), and clarified the `SESSION_KEYS` comment to record that Phase 30 added no new keys. The persona stubs, `PERSONAS` map, `applyPersonaForJourney`, and route registration are untouched.

## Decisions Made
- **No new cw- SESSION_KEYS:** the debug dump is stateless (reads computed data, writes nothing) and the provisional thresholds config lives in `casework-engine.js` (D-09; runtime override deferred), so the scaffold's single `cw-persona` key is unchanged. The comment now states Phase 30 added no keys.
- **Dump payload `{ cases, split, thresholds }`:** `thresholds: engine.THRESHOLDS` is included (optional per plan) so the provisional config is visible in the dump alongside the case list and split it drives.
- **Persona applied on the debug request too:** `applyPersonaForJourney` runs before the branch, matching the scaffold's per-route persona discipline.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None. All automated acceptance-criteria gates and the end-to-end server check passed first time.

## Verification
- **Module loads + registers:** `node -e require('./app/routes/v3/casework.js')` confirms `registerCaseworkRoutes` is still exported.
- **Grep gates:** `req.query.debug === 'cases'`, `buildAllCases`/`getSplit`, and the `require('../../lib/casework-engine')` lib path all match; no HTML strings (`res.send('<...`) present; no foreign session prefixes or foreign-module imports in code lines.
- **SESSION_KEYS cw-prefixed:** verified all values start with `cw-` (`['cw-persona']`).
- **End-to-end (dev server on :3456):** `GET /v3/casework?debug=cases` returns `application/json` with top-level keys `cases` (160), `split` (`autoApprovable` 149, `flagged` 11, `counts`) and `thresholds`; `GET /v3/casework` (no param) returns `text/html` — the bare persona stub, not JSON.

## Known Stubs
None added by this plan. The Phase 29 persona view stubs remain intentionally bare per D-10 (Phase 31 builds the real dashboard); this plan's only output is the dev-only debug dump, which serves live-computed data from the engine (no placeholder/empty data).

## User Setup Required
None - no external service configuration required. The debug dump is a dev verification aid; per threat T-30-05 it should stay unlinked from any UI and is not for production.

## Next Phase Readiness
- **Phase 31 (dashboard):** the `?debug=cases` dump confirms the scheme-wide split (149 auto / 11 flagged over 160 units) and the flagged, team-lead-bound case list are computable and correct — the dashboard can read `getSplit()` / `buildAllCases()` directly with confidence in the numbers.
- The route stays fully isolated (cw- only, engine-only import), so Phases 31–35 can build on the casework module without touching CoC main / allocation / per-process tools.

## Self-Check: PASSED

- FOUND: app/routes/v3/casework.js (debug branch present)
- FOUND commit: 5943bbc

---
*Phase: 30-risk-flagging-pipeline-at-scheme-scale*
*Completed: 2026-06-15*
