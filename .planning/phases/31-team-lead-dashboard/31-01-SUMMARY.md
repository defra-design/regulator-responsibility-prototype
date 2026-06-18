---
phase: 31-team-lead-dashboard
plan: 01
subsystem: casework
tags: [routes, dashboard, casework, team-lead, data-builder, mock-allocation]
requires:
  - app/lib/casework-engine.js (getSplit, buildAllCases) — Phase 30
provides:
  - GET /v3/caseworking/casework/dashboard (Variant A route)
  - GET /v3/caseworking/casework/dashboard--charts (Variant B route)
  - GET /v3/caseworking/casework/cases (filtered case list route)
  - getDashboardData(req) shared data builder
  - getCasesData(req) filtered case-list data builder
  - SESSION_KEYS.CASEWORKER_ASSIGNMENTS ('cw-caseworker-assignments') — Phase 32 hand-off key
  - MOCK_CASEWORKERS roster + seedCaseworkerAssignments(req)
affects:
  - app/routes/v3/casework.js
tech-stack:
  added: []
  patterns:
    - Two-route-per-variant with one shared data builder (D-05/D-06)
    - cw- session-prefix isolation; engine is the only cross-module require
    - Allocation state (assigneeName) kept separate from review/risk status (D-02)
    - Routes build plain data objects; no HTML strings (CLAUDE.md)
key-files:
  created: []
  modified:
    - app/routes/v3/casework.js
decisions:
  - "Default landing variant = numeric cards + per-process table (/dashboard); doughnut/chart on /dashboard--charts (D-05 Claude's-discretion)"
  - "Mock caseworkers: Sarah Sheridan (cs-cw-01), James Okafor (cs-cw-02), Priya Nair (cs-cw-03); 11 flagged cases distributed round-robin 4/4/3 (D-01)"
  - "Assignments seeded in session under cw-caseworker-assignments — Phase 32 reassigns through the same key"
  - "do-next sort: red-first then oldest period string ascending (2025 < 2026), top 5 (D-07/D-08)"
metrics:
  duration: 6min
  completed: 2026-06-18
---

# Phase 31 Plan 01: Team-lead dashboard route/data foundation Summary

Extended `app/routes/v3/casework.js` with the route and data foundation every Phase 31 dashboard view depends on: a mock-caseworker roster, a session-seeded assignment map, two engine-sourced data builders, and three new team-lead GET routes (two dashboard variants + a filtered case list).

## What was built

**Task 1 — roster, assignment seed, session key** (commit `0f65057`)
- Extended `SESSION_KEYS` with `CASEWORKER_ASSIGNMENTS: 'cw-caseworker-assignments'` — the Phase 32 hand-off key (allocation will reassign through it).
- Added `MOCK_CASEWORKERS` constant: Sarah Sheridan (`cs-cw-01`, matches the existing caseworker persona), James Okafor (`cs-cw-02`), Priya Nair (`cs-cw-03`).
- Added idempotent `seedCaseworkerAssignments(req)`: distributes the 11 flagged cases round-robin across the 3 caseworkers (4/4/3, no worker gets 0), keyed `case.key → { caseworkerId, caseworkerName }`, stored in session. Returns early if already seeded.

**Task 2 — data builders + three routes** (commit `656681b`)
- `getDashboardData(req)`: seeds assignments, reads `engine.getSplit()` and `engine.buildAllCases()` once. Returns a plain data object with `flaggedCount=11 / autoCount=149 / totalCount=160`, `autoPct`/`flaggedPct`, a `perProcess` breakdown (packaging 6, certificate 2, approved-person 2, registration 1) each carrying a `drillDownHref`, a `doNext` top-5 shortlist (red-first then oldest period, each enriched with `assigneeName` + `openHref`), a `caseworkers` workload array (per-mock-caseworker open/flagged counts), and `activeNav: 'dashboard'`.
- `getCasesData(req)`: filters `buildAllCases()` by `?process=` / `?severity=` (red|amber) / `?split=` (flagged|auto) with strict equality, enriches each row with `assigneeName` (separate from status, D-02) and a deep-link `openHref`, returns the filter state + `activeNav: 'cases'`.
- Registered `GET /caseworking/casework/dashboard`, `/dashboard--charts`, and `/cases` — each calls `applyPersonaForJourney(req, 'team-lead')` as its first statement; both dashboard routes share the identical `getDashboardData()` (D-06).

## How it was verified

- `?debug=cases` JSON still returns total 160 / auto 149 / flagged 11 (existing route untouched).
- Live server probe: all three new routes return "template not found: v3/caseworking/casework/{dashboard,dashboard--charts,cases}" — confirming each route is registered and the data builder ran to completion without crashing (view files are Wave 2, plans 31-02..05).
- Data-builder logic verified against the engine: doNext length 5, all red, ordered 2025 packaging before 2026 certificate; caseworker workload 4/4/3; packaging unfiltered 40 / packaging flagged 6; severity=red 7; split=flagged 11; no-filter 160.
- Source assertions: no `res.send`/`res.write`/HTML string literals in handlers; only `require('../../lib/casework-engine')` (no CoC main / CoC allocation / per-process allocation imports); `applyPersonaForJourney(req, 'team-lead')` first in every new handler.

## Deviations from Plan

None — plan executed exactly as written. The MOCK_CASEWORKERS names (James Okafor, Priya Nair) and the default landing variant were Claude's-discretion choices the plan/CONTEXT explicitly delegated; both follow the plan's recommended shape.

## Known Stubs

The three GET routes intentionally point at view files that do not exist yet (`dashboard.njk`, `dashboard--charts.njk`, `cases.njk`). This is by design: Plan 31-01 is the route/data foundation; Wave 2 plans (31-02 through 31-05) build the views. The routes pass correct data objects today, so each view can be added without further route changes. Not a blocking stub — the plan's own verification treats "template not found" as the success signal for this plan.

## Self-Check: PASSED

- FOUND: app/routes/v3/casework.js
- FOUND commit: 0f65057 (Task 1)
- FOUND commit: 656681b (Task 2)
- OK: no files created under the old app/views/v3/casework/ path
