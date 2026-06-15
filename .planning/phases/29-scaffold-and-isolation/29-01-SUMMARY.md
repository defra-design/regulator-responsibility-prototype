---
phase: 29-scaffold-and-isolation
plan: 01
subsystem: v3-casework
tags: [scaffold, isolation, casework, routing, personas, v4.0]
requires:
  - app/routes/v3/index.js (registerXxxRoutes convention)
  - app/views/layouts/v3.njk (v3 layout chain)
provides:
  - app/routes/v3/casework.js (isolated casework route module; registerCaseworkRoutes export)
  - GET /v3/casework (persona-switchable stub renderer)
  - cw-* SESSION_KEYS single source of truth
  - PERSONAS map (team-lead, caseworker) + applyPersonaForJourney
affects:
  - app/routes/v3/index.js (one require + one registration call)
  - app/views/index.njk (casework discovery card)
tech-stack:
  added: []
  patterns:
    - Persona machinery copied verbatim from allocation.js (reduced to two keys)
    - cw- session-key prefix as the isolation boundary (E2E-03)
    - Bracketed placeholder copy for fresh, no-source-of-truth pages (CLAUDE.md)
key-files:
  created:
    - app/routes/v3/casework.js
    - app/views/v3/casework/team-lead.njk
    - app/views/v3/casework/caseworker.njk
  modified:
    - app/routes/v3/index.js
    - app/views/index.njk
decisions:
  - "Casework index card placed as the lead card under 'Future iterations' (active v4.0 milestone work), before the org single view card"
  - "Manual govuk-tag--green New marker hand-written (iterations.js featureDelta only feeds the five CoC main/ folders, not a top-level area — D-05)"
metrics:
  duration: ~6min
  completed: 2026-06-15
---

# Phase 29 Plan 01: Casework Scaffold and Isolation Summary

Built the fourth isolated v3 module — a thin, no-UI casework scaffold (`app/routes/v3/casework.js`) that renders bare persona stubs via `GET /v3/casework`, locks the `cw-` session-key namespace as the single source of truth, copies the two-key persona machinery (team-lead, caseworker) verbatim from allocation, registers in one line, and surfaces a discoverable index card with both persona deep links.

## What Was Built

**Task 1 — Isolated casework route module and bare persona stubs** (commit `b7def6a`)
- `app/routes/v3/casework.js`: a fully self-contained module with a header comment documenting its isolation contract, `var version = 'v3'`, a `cw-`-only `SESSION_KEYS` block (`PERSONA: 'cw-persona'` — seeded thin per D-06), a `PERSONAS` map reduced to exactly `team-lead` (cs-tl-01, Rachel Adams) and `caseworker` (cs-cw-01, Sarah Sheridan), `applyPersonaForJourney` copied verbatim, and a single `GET /casework` handler. The handler reads `req.query.view`, resolves to `caseworker` only when it equals `'caseworker'` and otherwise defaults to `team-lead` (D-02/D-03), applies the persona, and renders `v3/casework/<view>` with a raw data object. The `require` block is empty — no node/kit imports needed for a scaffold; nothing from CoC main, CoC allocation, per-process allocation, coc-utils, or certificates.json.
- `app/views/v3/casework/team-lead.njk` and `caseworker.njk`: bare stubs that `{% extends "layouts/" + version + ".njk" %}`, with a `pageTitle` block and a `content` block containing a govuk grid row/column, an `<h1 class="govuk-heading-l">` and a `<p class="govuk-body">` — bracketed placeholder copy only (`[Casework — team lead]` / `[content coming]`). No header/nav shell, no back-link, no caption naming the persona.

**Task 2 — Route registration and discoverable index card** (commit `25c2fe1`)
- `app/routes/v3/index.js`: added one import (`const { registerCaseworkRoutes } = require('./casework');`) in the import block and one call (`registerCaseworkRoutes(router);`) in the registration block. Additive only — the default-currentUser middleware (:83-93) is untouched, so `?view=` always wins via per-route persona application.
- `app/views/index.njk`: added a simplified `index__card--mvp` card under "Future iterations" with an `<h3 class="govuk-heading-m">` heading, a hand-written `govuk-tag govuk-tag--green` "New" marker, a placeholder description, and a `govuk-list govuk-list--spaced` with two `govuk-link` persona deep links (`/v3/casework?view=team-lead`, `/v3/casework?view=caseworker`). No `changeTags`/`changeFiles` macros, no govukTabs.

## Verification

All plan automated checks passed:
- Task 1: export check (`registerCaseworkRoutes` is a function), isolation check (no `coc-`/`mvp-coc-`/`m3-`/`mr3-`/`v2-allocations` strings after comment-stripping; no forbidden imports), stubs check (both extend the layout and contain `govuk-heading-l`).
- Task 2: registration check (exactly one require + one call), index card check (both persona links + `govuk-tag--green` present), router-load check (`require('./app/routes/v3/index.js')` loads — every existing module registers without error).
- Confirmed the default-currentUser middleware in index.js is unchanged (single occurrence, untouched).

## Deviations from Plan

None — plan executed exactly as written. No auto-fixes, no architectural decisions, no auth gates.

**Note on render smoke test:** An optional standalone Nunjucks render of the stubs (beyond the plan's automated checks) failed in the isolated harness with `template not found: layouts/main.html`. This is a harness limitation, not a defect: `layouts/main.html` is injected by the GOV.UK Prototype Kit at boot and is not present under `app/views/layouts/` (which holds only the version layouts). The stubs use the identical `{% extends "layouts/" + version + ".njk" %}` pattern as the working reference `main/accept-certificate.njk`, and `layouts/v3.njk` (which extends `main.html`) is intact — so the stubs render correctly under the real app. The plan's three automated verifications, which are the source of truth, all passed.

## Known Stubs

The two persona views are intentional bare stubs for this thin scaffold phase (D-04): `[Casework — team lead]`/`[Casework — caseworker]` headings with `[content coming]` body, and `[Casework]`/`[Description]` placeholders on the index card. These are by design — Phase 29 deliberately ships no feature UI, no header/nav shell, and no data file (`casework-poc.json` belongs to Phase 30, D-07). Content and UI are owned by Phases 30–35.

## Self-Check: PASSED

- FOUND: app/routes/v3/casework.js
- FOUND: app/views/v3/casework/team-lead.njk
- FOUND: app/views/v3/casework/caseworker.njk
- FOUND commit: b7def6a (feat(29-01): scaffold isolated casework route module and persona stubs)
- FOUND commit: 25c2fe1 (feat(29-01): register casework routes and add index card)
- Working tree clean after both task commits
