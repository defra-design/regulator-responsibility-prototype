---
phase: 31-team-lead-dashboard
verified: 2026-06-18T12:00:00Z
status: passed
score: 5/5 roadmap success criteria verified
overrides_applied: 0
re_verification:
  previous_status: human_needed
  previous_score: 5/5
  gaps_closed:
    - "WR-01: Doughnut hover over the flagged (red) slice dereferences undefined — fixed by setting --stop2: 100% and --stop3: 100% on the ring element"
    - "WR-02: Per-process drill-down showed all cases, not just flagged — fixed by appending &split=flagged to each drillDownHref"
    - "WR-03: Workload panel Open cases and Flagged columns were always identical — fixed by seeding NON_FLAGGED_PER_CASEWORKER=3 auto cases per caseworker"
    - "WR-04: Case list and do-next table rendered raw process token — fixed by rendering case.processLabel in both templates and filterProcessLabel in cases.njk caption"
  gaps_remaining: []
  regressions: []
gaps: []
deferred: []
---

# Phase 31: Team-lead dashboard — Verification Report

**Phase Goal:** Give the team lead a scheme-wide view of what needs actioning across all four processes — the cleared majority always visible alongside the flagged minority — with drill-downs into filtered lists and per-caseworker workload to aid allocation, built in two visual variants for research comparison.
**Verified:** 2026-06-18T12:00:00Z
**Status:** passed
**Re-verification:** Yes — after gap closure (WR-01..04 fixed in commits e436e12, 9255046, 66483a9, ffa134a)

---

## Goal Achievement

### Observable Truths (Roadmap Success Criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Team lead sees scheme-wide stats broken down by all four processes | VERIFIED | `dashboard-headline-cards.njk` iterates `PROCESS_META` order (`packaging`, `registration`, `approved-person`, `certificate`) over `perProcess` data from the engine; each process gets a row with its flagged count and a drill-down link |
| 2 | Auto-approved vs flagged split shown with total denominator, cleared majority always visible | VERIFIED | `dashboard-headline-cards.njk`: two stat cards each show `{{ flaggedCount }}` / `{{ autoCount }}` with `of {{ totalCount | numComma }}` denominator; `dashboard-doughnut.njk` shows the same split as a two-slice chart; all figures live from the engine |
| 3 | "Do this next" list shown, and each dashboard figure drills into matching filtered list | VERIFIED | `do-next-list.njk` renders up to 5 items from `doNext` array sorted red-first then oldest period; per-process drill-downs link to `cases?process=<token>&split=flagged` (WR-02 fixed — line 181 of casework.js); `getCasesData()` filters on `?process=`, `?severity=`, `?split=` |
| 4 | Each caseworker's open and flagged workload shown, distinct from review status | VERIFIED | `workload-panel.njk` renders Open cases and Flagged as separate columns; `seedCaseworkerAssignments()` now seeds 11 flagged cases PLUS 3 non-flagged auto cases per caseworker (WR-03 fixed); rendered Open 7/7/6 vs Flagged 4/4/3; `if (c.flagged)` branch is genuinely live |
| 5 | Headline numbers in two variants — numeric cards + per-process table, and doughnut/chart split — both reachable | VERIFIED | `dashboard.njk` (Variant A) and `dashboard--charts.njk` (Variant B) both exist; doughnut ring now sets `--stop2: 100%; --stop3: 100%` (WR-01 fixed — line 54 of dashboard-doughnut.njk) so hover on the red slice returns `slices[1]` not undefined |

**Score:** 5/5 roadmap success criteria verified — all four code-review warnings resolved.

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/routes/v3/casework.js` | Three GET routes + data builders + SESSION_KEYS + MOCK_CASEWORKERS | VERIFIED | Routes at `/caseworking/casework/dashboard`, `/caseworking/casework/dashboard--charts`, `/caseworking/casework/cases` registered; `NON_FLAGGED_PER_CASEWORKER = 3` constant added (WR-03); `drillDownHref` appends `&split=flagged` (WR-02); `filterProcessLabel` returned from `getCasesData()` (WR-04) |
| `app/views/v3/caseworking/casework/dashboard.njk` | Variant A page scaffold | VERIFIED | Extends v3 layout; includes casework-shell, dashboard-headline-cards, do-next-list, workload-panel; variant toggle present |
| `app/views/v3/caseworking/casework/includes/dashboard-headline-cards.njk` | Stat cards + per-process table | VERIFIED | Two stat cards; per-process govukTable with `drillDownHref` drill-down links (now carry `&split=flagged`) |
| `app/views/v3/caseworking/casework/dashboard--charts.njk` | Variant B page scaffold | VERIFIED | Identical structure to Variant A; includes dashboard-doughnut instead of headline-cards |
| `app/views/v3/caseworking/casework/includes/dashboard-doughnut.njk` | Two-slice doughnut + legend + SR table | VERIFIED | Line 54: ring sets `--stop1: {{ stop1 }}%; --stop2: 100%; --stop3: 100%;` — WR-01 fixed; comment explains why all three stops are needed for the two-slice case |
| `app/views/v3/caseworking/casework/includes/casework-shell.njk` | Casework header + Dashboard/Cases nav | VERIFIED | moj-sub-navigation with two items; aria-current conditional on activeNav |
| `app/views/v3/caseworking/casework/includes/do-next-list.njk` | Top-5 govukTable, 6 columns | VERIFIED | Line 32: `{ text: case.processLabel }` renders the human label (WR-04 fixed); doc-comment lists `processLabel` as a provided field |
| `app/views/v3/caseworking/casework/includes/workload-panel.njk` | Per-caseworker govukTable | VERIFIED | Open cases and Flagged as separate columns; WR-03 fixed — Open 7/7/6 vs Flagged 4/4/3 |
| `app/views/v3/caseworking/casework/cases.njk` | Filtered case list | VERIFIED | Line 76: `{ text: case.processLabel }` (WR-04 fixed); line 33: `[{{ filterProcessLabel }} cases]` caption uses route-computed label (WR-04 fixed) |
| `app/assets/sass/_casework.scss` | Scoped .casework SCSS partial | VERIFIED | Scoped under `.casework { }` wrapper; govuk-spacing(), govuk-colour(), govuk-font() throughout; no raw px or hex |
| `app/assets/sass/application.scss` | @import "casework.scss" registered | VERIFIED | `@import "casework.scss"` present at line 14 |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `casework.js getDashboardData()` | `casework-engine.js getSplit() + buildAllCases()` | `require('../../lib/casework-engine')` | WIRED | Lines 158-160: engine.getSplit() and engine.buildAllCases() both called; no hardcoded counts |
| `getDashboardData()` | `req.session.data['cw-caseworker-assignments']` | seedCaseworkerAssignments(req) called first | WIRED | Line 157: seedCaseworkerAssignments(req) called before any data access; now seeds flagged cases PLUS 3 non-flagged per caseworker (WR-03) |
| `dashboard.njk` | `includes/casework-shell.njk` | `{% include %}` | WIRED | Line 29 |
| `dashboard.njk` | `includes/dashboard-headline-cards.njk` | `{% include %}` | WIRED | Line 45 |
| `dashboard.njk` | `includes/do-next-list.njk` + `includes/workload-panel.njk` | `{% include %}` | WIRED | Lines 48-49 |
| `dashboard--charts.njk` | `includes/dashboard-doughnut.njk` | `{% include %}` | WIRED | Line 47 |
| `dashboard-headline-cards.njk` | `/v3/caseworking/casework/cases?process=<token>&split=flagged` | govukTable drill-down links | WIRED | `drillDownHref` now carries `&split=flagged` (WR-02 fixed — casework.js line 181); "[View flagged]" link lands on the correct flagged subset |
| `cases.njk` | `/v3/caseworking/org-single-view-poc` | openHref in each row | WIRED | Route uses `/caseworking/org-single-view-poc` path which matches the org-single-view-poc route registration |
| `dashboard-doughnut.njk` | `app-full-doughnut` JS module | `data-module="app-full-doughnut"` | WIRED | data-module present; all three CSS stops set; `--stop2: 100%; --stop3: 100%` ensures hover on the red arc returns `slices[1]` not undefined (WR-01 fixed) |
| `_casework.scss` | `application.scss` | `@import "casework.scss"` | WIRED | Line 14 of application.scss |

---

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|--------------|--------|-------------------|--------|
| `dashboard-headline-cards.njk` | flaggedCount, autoCount, totalCount, perProcess | `getDashboardData()` → `engine.getSplit()` → `casework-poc.json` (40 producers × 4 processes = 160 cases) | Yes — live engine computation, no hardcoded counts | FLOWING |
| `do-next-list.njk` | doNext (array up to 5) | `getDashboardData()` → `split.flagged` sorted + sliced → session assignments for assigneeName | Yes — seeded from engine flagged list | FLOWING |
| `workload-panel.njk` | caseworkers (array of 3) | `getDashboardData()` → MOCK_CASEWORKERS cross-referenced with assignments | Yes — WR-03 fixed; openCount (7/7/6) > flaggedCount (4/4/3); `if (c.flagged)` branch is live because non-flagged cases are now in the assignment map | FLOWING |
| `dashboard-doughnut.njk` | autoCount, flaggedCount, totalCount | Same as headline-cards | Yes — live from engine | FLOWING |
| `cases.njk` | cases (filtered array) | `getCasesData()` → `engine.buildAllCases()` filtered by `?process` / `?severity` / `?split`; `split=flagged` reads `c.flagged` from the engine (NOT from the assignment map) | Yes — live engine data, filter applies correctly; engine's `c.flagged` flag is set by `buildCaseItem()` from `unitSignals.length > 0`, independent of the seeded assignment map | FLOWING |

---

### Regression Check: Engine split and flagged-filter isolation

The WR-03 expanded seed adds to `casework.js` only — it does not touch `casework-engine.js`. The engine's `getSplit()` is a pure function over the static 40-producer fixture and returns deterministic counts (auto 149 / flagged 11 / total 160). The `split=flagged` filter in `getCasesData()` (line 263) reads `c.flagged !== true` directly from the engine's computed case object — not from the session assignment map — so seeding additional non-flagged cases into the assignment map has no effect on which cases the filtered case list shows. The two-column distinction in the workload panel (`openCount` for all assigned cases; `flaggedLoad` for the flagged subset) is correctly implemented at lines 217-221 of casework.js.

---

### Behavioral Spot-Checks

| Behavior | Method | Result | Status |
|----------|--------|--------|--------|
| 40 producers × 4 processes = 160 total cases | `casework-poc.json` producer count: 40; `PROCESS_ORDER` has 4 entries in engine | 40 × 4 = 160 confirmed | PASS |
| WR-01: doughnut ring sets all three CSS stops | `dashboard-doughnut.njk` line 54 | `--stop1: {{ stop1 }}%; --stop2: 100%; --stop3: 100%;` present | PASS |
| WR-02: per-process drillDownHref appends &split=flagged | `casework.js` line 181 | `'&split=flagged'` literal appended to href construction | PASS |
| WR-03: NON_FLAGGED_PER_CASEWORKER constant present and used | `casework.js` lines 75, 106 | Constant = 3; `split.autoApprovable.slice(0, autoCount)` loop adds non-flagged cases to the assignment map | PASS |
| WR-03: workload builder `if (c.flagged)` branch is live | `casework.js` lines 217-221 | `openCount` increments for all assigned cases; `if (c.flagged) flaggedLoad += 1` executes only for flagged cases; non-flagged cases are now in the map | PASS |
| WR-03: engine getSplit() not modified | `casework-engine.js` — no changes | Engine is unmodified; `c.flagged` property set by `buildCaseItem()` from `unitSignals.length > 0` | PASS |
| WR-03: split=flagged filter reads c.flagged not assignment map | `casework.js` line 263 | `if (split === 'flagged' && c.flagged !== true) return false` — reads engine property directly | PASS |
| WR-04: cases.njk renders processLabel not raw process token | `cases.njk` line 76 | `{ text: case.processLabel }` | PASS |
| WR-04: cases.njk caption uses filterProcessLabel | `cases.njk` line 33 | `[{{ filterProcessLabel }} cases]` | PASS |
| WR-04: filterProcessLabel sourced from processLabelFor() in route | `casework.js` line 289 | `filterProcessLabel: req.query.process ? processLabelFor(req.query.process) : null` | PASS |
| WR-04: do-next-list.njk renders processLabel not raw process token | `do-next-list.njk` line 32 | `{ text: case.processLabel }` | PASS |
| WR-04: doNext items carry processLabel from route | `casework.js` line 200 | `processLabel: processLabelFor(c.process)` in the doNext map | PASS |
| SESSION_KEYS.CASEWORKER_ASSIGNMENTS isolation maintained | `casework.js` line 32 | Key is `'cw-caseworker-assignments'` (cw- prefix preserved) | PASS |
| seedCaseworkerAssignments remains idempotent | `casework.js` line 90 | `if (req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS]) return` guard present | PASS |
| applyPersonaForJourney called first in all three new handlers | `casework.js` lines 343, 349, 355 | First statement in each handler | PASS |
| No HTML strings in route data builders | `casework.js` getDashboardData / getCasesData | No angle brackets in data builder functions | PASS |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|---------|
| DASH-01 | 31-01, 31-03 | Team lead sees scheme-wide stats across all four processes | SATISFIED | Per-process govukTable in dashboard-headline-cards.njk iterates all four processes; flagged counts per process sourced live from engine |
| DASH-02 | 31-01, 31-03, 31-04 | Auto-approved vs flagged split with total denominator | SATISFIED | Both dashboard variants show flaggedCount / autoCount with "of totalCount" denominator; totalCount always visible |
| DASH-03 | 31-01, 31-02 | Nearing-deadline / highest-risk "do this next" list | SATISFIED | do-next-list.njk renders top 5 from `doNext` sorted red-first then oldest period; shown in both variants |
| DASH-04 | 31-01, 31-05 | Drill-down from dashboard figure into matching filtered list | SATISFIED | Per-process drill-downs now link to `cases?process=<token>&split=flagged` (WR-02 fixed); `getCasesData()` filters on `?process` / `?severity` / `?split` |
| DASH-05 | 31-03, 31-04 | Two visual variants for research comparison | SATISFIED | Variant A (dashboard.njk + dashboard-headline-cards.njk) and Variant B (dashboard--charts.njk + dashboard-doughnut.njk) both exist with variant toggle |
| DASH-06 | 31-01, 31-02, 31-05 | Each caseworker's open and flagged workload shown | SATISFIED | workload-panel.njk renders Open cases and Flagged as separate columns with distinct figures (7/4, 7/4, 6/3) following WR-03 fix |

No orphaned requirements — all six DASH-01..06 IDs claimed in PLAN frontmatter match REQUIREMENTS.md definitions and are marked `[x]` as complete.

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `app/routes/v3/casework.js` | 198,203,204 | `autoPct`, `flaggedPct`, `split` returned but no template consumes them | Info | Dead return fields; doughnut recomputes in-template — unchanged from initial review; not a blocker |

No TBD / FIXME / XXX debt markers found in any phase-31-modified files.

WR-01, WR-02, WR-03, WR-04 warning-level anti-patterns from the initial verification are resolved. The remaining info-level item (IN-01: dead return fields) is noted; IN-02, IN-03, IN-04 remain open as info-level observations with no impact on goal achievement.

---

### Human Verification Required

None. All previously flagged human-verification items were code defects that have been fixed:

- WR-01 (doughnut hover TypeError) — fixed by setting `--stop2: 100%; --stop3: 100%` on the ring element; the JS interaction now resolves the red arc to `slices[1]` correctly
- WR-02 (drill-down count mismatch) — fixed by appending `&split=flagged` to all per-process drillDownHrefs
- WR-03 (identical open/flagged columns) — fixed by seeding additional non-flagged open cases per caseworker; columns now show distinct figures

No residual items require human testing to determine acceptability for research sessions.

---

### Gaps Summary

No gaps. All five roadmap success criteria are verified, all four code-review warnings are resolved, all six DASH requirements are satisfied, and no new regressions were introduced. The phase goal is achieved.

---

_Verified: 2026-06-18T12:00:00Z_
_Verifier: Claude (gsd-verifier)_
