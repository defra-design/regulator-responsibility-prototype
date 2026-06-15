---
phase: 29-scaffold-and-isolation
verified: 2026-06-15T00:00:00Z
status: passed
score: 9/9 must-haves verified
overrides_applied: 0
re_verification: false
---

# Phase 29: Scaffold and Isolation — Verification Report

**Phase Goal:** Lock the casework namespace, route registration, `cw-*` session constants, and persona plumbing before any feature work (prerequisite, no UI). This is a deliberately THIN, no-UI scaffold — bare persona stubs only, no feature UI, no data file, no header/nav shell.
**Verified:** 2026-06-15
**Status:** PASSED
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Navigating to /v3/casework/ renders a casework page served from views/v3/casework/, registered via one line in routes/v3/index.js | VERIFIED | `registerCaseworkRoutes(router)` at index.js:114; GET `/casework` renders `v3/casework/<view>` via `res.render(version + '/casework/' + view, ...)` at casework.js:88 |
| 2 | Each persona renders a bare placeholder stub (h1 + bracketed [content coming] token) reusing the v3 layout, with no shared casework header/nav shell | VERIFIED | Both stubs: `{% extends "layouts/" + version + ".njk" %}`, `<h1 class="govuk-heading-l">[Casework — team lead/caseworker]</h1>`, `<p class="govuk-body">[content coming]</p>`. No extra blocks, no nav shell. |
| 3 | ?view=team-lead (or no param) renders the team-lead stub; ?view=caseworker renders the caseworker stub | VERIFIED | casework.js:86: `var view = req.query.view === 'caseworker' ? 'caseworker' : 'team-lead'` — exact whitelist plus safe default |
| 4 | Persona switching writes the matched currentUser into session, mirroring allocation | VERIFIED | `applyPersonaForJourney` writes `req.session.data['currentUser']` from the matched persona (casework.js:68). Note: WR-01 latent gap (below). |
| 5 | All cw-* session-key constants are declared up front in one SESSION_KEYS block; no foreign-prefix key appears in casework.js | VERIFIED | SESSION_KEYS = `{ PERSONA: 'cw-persona' }`. Automated isolation check passed: no `coc-`, `mvp-coc-`, `m3-`, `mr3-`, or `v2-allocations` strings (comment-stripped). |
| 6 | casework.js imports nothing from CoC main, CoC allocation, or the per-process allocation tools; it deep-links out only | VERIFIED | Zero `require` statements in casework.js. Automated check confirmed no forbidden imports. |
| 7 | The v3 index page links /v3/casework with a manual New marker and both persona entry points | VERIFIED | index.njk:268–278: `index__card--mvp` card with `govuk-tag govuk-tag--green` "New" marker, links to `/v3/casework?view=team-lead` and `/v3/casework?view=caseworker`. No `changeTags`/`changeFiles` macros, no govukTabs. |
| 8 | CoC main, CoC allocation, and per-process allocation routes still load and work unchanged after registration | VERIFIED | `node -e "require('./app/routes/v3/index.js')"` loads cleanly (all 15 prior modules + casework = 16 total). No displacing edits — additive only. |
| 9 | No app/data/casework-poc.json and no unified cross-process case record created in this phase | VERIFIED | `casework-poc.json` does not exist. No SCSS partial created by Phase 29 — `_caseworking-patterns.scss` predates Phase 29 (earliest commit: `3344c96`, well before Phase 29 commits `b7def6a`/`25c2fe1`). |

**Score:** 9/9 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/routes/v3/casework.js` | Isolated casework route module: PERSONAS map, applyPersonaForJourney, SESSION_KEYS (cw-), GET /casework, registerCaseworkRoutes export | VERIFIED | 93 lines, substantive, exports `registerCaseworkRoutes`, contains all required elements. |
| `app/views/v3/casework/team-lead.njk` | Bare team-lead persona stub extending the v3 layout | VERIFIED | 14 lines, extends layout, h1 with bracketed placeholder, no invented copy. |
| `app/views/v3/casework/caseworker.njk` | Bare caseworker persona stub extending the v3 layout | VERIFIED | 14 lines, extends layout, h1 with bracketed placeholder, no invented copy. |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `app/routes/v3/index.js` | `app/routes/v3/casework.js` | `require('./casework')` + `registerCaseworkRoutes(router)` | WIRED | Exactly one import (index.js:81), exactly one registration call (index.js:114). Automated check passed. |
| `app/routes/v3/casework.js` | `views/v3/casework/{view}.njk` | `res.render` in GET /casework | WIRED | casework.js:88: `res.render(version + '/casework/' + view, { activeView: view })`. Both template files exist. |
| `app/views/index.njk` | `/v3/casework` | Card with team-lead and caseworker persona links | WIRED | index.njk:275-276: `href="/v3/casework?view=team-lead"` and `href="/v3/casework?view=caseworker"`. Both `govuk-link`. Automated check passed. |

---

### Data-Flow Trace (Level 4)

Not applicable. Phase 29 delivers no data-rendering components — persona stubs contain only static bracketed placeholder copy. SESSION_KEYS.PERSONA is declared but not yet consumed (by design — Phase 30 wires it). No dynamic data flows to verify.

---

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| registerCaseworkRoutes is a function | `node -e "const {registerCaseworkRoutes}=require('./app/routes/v3/casework.js'); ..."` | `export ok` | PASS |
| Isolation: no foreign session-key prefix, no forbidden imports | Automated isolation check (comment-stripped source) | `isolation ok` | PASS |
| Both stubs extend layout and have govuk-heading-l | `node -e "const fs=require('fs'); ['team-lead','caseworker'].forEach(...)"` | `stubs ok` | PASS |
| Exactly one require + one call in index.js | Registration count check | `registration ok` | PASS |
| Both persona links + green New marker in index.njk | Pattern match on index.njk | `index card ok` | PASS |
| v3 router loads — all 16 modules register | `node -e "require('./app/routes/v3/index.js')"` | Clean load, no throw | PASS |
| SESSION_KEYS all cw- prefixed | Value extraction and prefix check | `SESSION_KEYS ok, values: 'cw-persona'` | PASS |
| PERSONAS has exactly team-lead + caseworker | Key presence/absence check | All four checks true | PASS |
| GET handler reads query.view and defaults to team-lead | Source pattern checks | All three checks true | PASS |

---

### Probe Execution

Not applicable — no probes declared in PLAN frontmatter and this is not a migration/tooling phase.

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|---------|
| E2E-03 | 29-01-PLAN.md | The new casework area is fully isolated — it does not modify or break CoC main, CoC allocation, or the per-process allocation tools | SATISFIED | Zero imports in casework.js (no require statements at all). No foreign session-key prefix. All 15 pre-existing route modules load unmodified. Router loads cleanly with all modules. |

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (none) | — | No TBD, FIXME, XXX, TODO, HACK, or PLACEHOLDER markers in any Phase 29 file | — | — |

No debt markers. The bracketed tokens (`[Casework — team lead]`, `[content coming]`, `[Casework]`, `[Description]`) are intentional placeholder copy per CLAUDE.md convention, not anti-patterns.

---

### Latent Issue Carried Forward (not a gap for Phase 29)

**WR-01** (from code review, confirmed by verification): `applyPersonaForJourney` cannot refresh the caseworker persona when the v3 default-currentUser middleware has already set `{ id: 'cs-cw-01', role: 'caseworker' }` in session. The guard compares `id` and `role` only — both match the caseworker persona — so the refresh no-ops, leaving `teamLabel` and `roleLabel` absent. This is a latent trap for Phase 30 when casework pages first render those fields.

This is a **WARNING for Phase 30**, not a blocker for Phase 29: the bare stubs render no user fields, so the gap has no visible effect now. The code review (29-REVIEW.md WR-01) documents the fix. Phase 30 must address it before rendering `currentUser.teamLabel` or `currentUser.roleLabel` in casework views.

**IN-04** (from code review): `app/views/v3/casework/` has no `README.md`. CLAUDE.md convention calls for per-feature-folder README. Minor hygiene gap; no functional impact on Phase 29 goal. Can be addressed in Phase 30 setup.

---

### Human Verification Required

None. This phase delivers no visual UI beyond bare bracketed stubs. All truths are verifiable from source alone.

---

### Gaps Summary

No gaps. All 9 must-have truths verified. E2E-03 satisfied. Phase goal achieved.

The scaffold is correctly THIN: route module, two persona stubs, one registration line, one index card — exactly what was specified. Nothing more was built. No casework-poc.json, no SCSS partial (the pre-existing `_caseworking-patterns.scss` predates this phase), no header/nav shell, no feature UI.

The WR-01 stale-persona issue and IN-04 missing README are carry-forward items for Phase 30 — they are not Phase 29 gaps because the bare stubs do not surface the broken behaviour.

---

_Verified: 2026-06-15_
_Verifier: Claude (gsd-verifier)_
