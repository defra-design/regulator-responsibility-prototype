---
phase: 32-allocation
plan: "01"
subsystem: casework-allocation
tags: [allocation, routes, unit-tests, jest, session, cw-module]
dependency_graph:
  requires: [Phase 31 - cw-caseworker-assignments session map seed]
  provides: [app/lib/casework-allocation.js, three allocation route handlers in casework.js]
  affects: [app/routes/v3/casework.js, getCasesData flash/error locals]
tech_stack:
  added: []
  patterns:
    - Pure function extraction into lib/ for Jest testability (mirrors dashboard.test.js/groupTasks precedent)
    - Two-step stash-then-pick assignment flow (POST stash → GET render → POST commit)
    - Read-then-delete one-shot session flash pattern
key_files:
  created:
    - app/lib/casework-allocation.js
    - tests/lib/casework-allocation.test.js
  modified:
    - app/routes/v3/casework.js
decisions:
  - Three cw- SESSION_KEYS added (ASSIGN_PENDING, ASSIGN_FLASH, ASSIGN_ERROR) — extends the single source of truth in casework.js
  - Pure lib approach: all logic in casework-allocation.js, route handlers do I/O only — keeps routes render-free per CLAUDE.md
  - pickerLocalsFor handles batch vs single distinction (Pitfall 6: no pre-select on batches)
  - Pre-existing test failures in coc-utils.test.js and prn-obligations.test.js logged as out-of-scope (pre-date this plan)
metrics:
  duration: "~10 minutes"
  completed: "2026-07-01"
  tasks: 2
  files: 3
---

# Phase 32 Plan 01: Casework Allocation Logic Layer Summary

Pure assignment functions + Jest tests (ALLOC-01..04) and three route handlers wiring the cw-caseworker-assignments session map to a two-step picker flow.

## What Was Built

**Task 1 (TDD):** Created `app/lib/casework-allocation.js` exporting six pure functions:
- `applyAssignment(assignments, keys, caseworker)` — returns new map with keys assigned (ALLOC-01, ALLOC-04)
- `applyUnassign(assignments, keys)` — returns new map with keys deleted (ALLOC-02)
- `validCaseworker(id, roster)` — whitelists assign-to field; null on unknown id (T-32-01)
- `filterKnownKeys(keys, knownKeys)` — drops injected keys not from the engine (T-32-02)
- `stripUnchecked(raw)` — normalises checkbox value, removes `_unchecked` sentinel (ALLOC-04)
- `pickerLocalsFor(assignments, pending)` — derives pre-selection state; no batch pre-select (D-06 / Pitfall 6)

Created `tests/lib/casework-allocation.test.js` — 25 tests covering all six functions and ALLOC-01..04 named per VALIDATION.md `-t` filter requirements.

**Task 2:** Extended `app/routes/v3/casework.js`:
- Added `ASSIGN_PENDING`, `ASSIGN_FLASH`, `ASSIGN_ERROR` to `SESSION_KEYS` (cw- prefix, E2E-03)
- `POST /caseworking/casework/assign-selected` — batch entry: strip sentinel, whitelist keys, stash, redirect to picker
- `GET /caseworking/casework/assign` — picker: validates `?case=` single-assign path, builds locals, renders `assign.njk`
- `POST /caseworking/casework/assign` — commit: assign via `applyAssignment` or unassign via `applyUnassign`; re-renders picker on validation error; sets one-shot flash; clears pending; redirects
- Extended `getCasesData` to read-then-delete `ASSIGN_FLASH` → `successBanner` and `ASSIGN_ERROR` → `assignError`

## Verification

- `npx jest tests/lib/casework-allocation.test.js` — 25/25 passing
- `node -e "require('./app/routes/v3/casework.js')"` — exits 0
- All named test filters pass: `assigns a case to a caseworker`, `batch assign`, `assignee separate from status`, `reassign`, `unassign`
- Isolation verified: no CoC/allocation imports in casework.js; `cw-` prefix on all new session keys
- No HTML strings in route handlers (CLAUDE.md hard rule)

## Deviations from Plan

### Pre-existing test failures (out of scope)

`npm test` exits 1 due to 15 pre-existing failures in `tests/lib/coc-utils.test.js` (`getMaterialBreakdown` tests) and `tests/lib/prn-obligations.test.js`. Confirmed pre-existing by running `npm test` at the Task 1 commit (before Task 2 changes) — same 15 failures. These are not caused by this plan's changes and are out of scope per deviation scope boundary rule.

Logged to: `.planning/phases/32-allocation/deferred-items.md`

## Known Stubs

None — this plan adds no view changes. The `assign.njk` template and view changes are Plan 02 scope.

## Threat Flags

No new network endpoints or trust boundaries beyond those documented in the plan's threat model. All mitigations implemented:
- T-32-01: `validCaseworker()` whitelists `assign-to` before any map write
- T-32-02: `filterKnownKeys()` drops unknown case keys before stash

## Self-Check: PASSED

- FOUND: app/lib/casework-allocation.js
- FOUND: tests/lib/casework-allocation.test.js
- FOUND commit: 9611865 (feat(32-01): add casework-allocation pure functions + Jest tests)
- FOUND commit: e7cf174 (feat(32-01): wire assign/unassign/batch routes + flash into casework.js)
