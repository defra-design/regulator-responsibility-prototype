---
phase: 26-coc-dashboard-progress-overview-with-half-doughnut-charts
verified: 2026-03-27T17:00:00Z
status: human_needed
score: 9/9 must-haves verified
re_verification: false
human_verification:
  - test: "Visual appearance of charts variant — half-doughnut arcs"
    expected: "Grey panel or bordered cards show 4 half-doughnut arcs in 2x2 grid with percentage inside arc, count below, category label underneath"
    why_human: "CSS rendering of conic-gradient arcs cannot be verified programmatically — visual shape, arc thickness, and readability require browser check"
  - test: "Visual appearance of stats variant — big-stat numbers"
    expected: "4 bordered cards in 2x2 grid with large bold count numbers, coloured header bands (grey/blue/green/red), and total orgs context text above grid"
    why_human: "Font size, colour contrast, and layout balance require browser rendering check"
  - test: "Session override count update"
    expected: "After accepting or cancelling a certificate and returning to a variant page, the chart/stat counts update to reflect the action"
    why_human: "Requires live prototype interaction — session state change and re-render cannot be verified by static code check"
---

# Phase 26: CoC Dashboard Progress Overview Verification Report

**Phase Goal:** Visual progress dashboard above the certificates list showing submission status counts via half-doughnut CSS charts and a big-stats typography variant
**Verified:** 2026-03-27
**Status:** human_needed — all automated checks pass, 3 items require browser/interaction verification
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Route handler passes `totalOrgs` count to all certificate page renders | VERIFIED | `getCertificatesRenderData` at line 206 calculates `totalOrgs`; returned in object at line 215; all 3 GET routes call this helper |
| 2 | Half-doughnut SCSS classes render a semicircular arc using conic-gradient | VERIFIED | `.v3-half-doughnut` (overflow:hidden, 200px/100px), `.v3-half-doughnut__arc` (border-radius:50%), `.v3-half-doughnut__cutout` exist at lines 750–794 in `_v3.scss` |
| 3 | Big-stat SCSS classes render large bold numbers with denominator text | VERIFIED | `.v3-big-stat`, `.v3-big-stat__number` (`govuk-font($size:80, $weight:bold)`), `.v3-big-stat__denominator` exist at lines 797–812 |
| 4 | Charts include accepts chart data variables and renders a half-doughnut with percentage, count, and label | VERIFIED | File exists with conic-gradient arcs for all 4 categories; uses `submittedCount`, `notSubmittedCount`, `acceptedCount`, `cancelledCount`, `totalOrgs`; renders `{{ percent }}%`, `{{ count }} of {{ totalOrgs }}`, label |
| 5 | Stats include accepts the same data variables and renders a big number with count and label | VERIFIED | File exists with `v3-big-stat__number` for all 4 categories; same data contract; total context shown as paragraph above grid |
| 6 | Charts variant page renders half-doughnut progress arcs above the tab navigation | VERIFIED | `certificates--charts.njk` exists; include at line 34 is after deadline banner block, before search panel at line 39 |
| 7 | Stats variant page renders large typographic numbers above the tab navigation | VERIFIED | `certificates--stats.njk` exists; include at line 34 is at identical insertion point |
| 8 | Both variant pages have identical tab navigation, search, and table functionality to the base page | VERIFIED | Both files contain `v3-search-panel`, `govuk-table` with same column headers; full base page content preserved |
| 9 | Session overrides from accept/cancel actions update chart and stat counts in real time | VERIFIED | POST handlers at lines 469–473 detect referer and redirect back to correct variant URL; `getCertificatesRenderData` reads session overrides via `enrichCertificates` |

**Score:** 9/9 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/routes/v3/mvp-coc.js` | `totalOrgs` variable in render call | VERIFIED | `getCertificatesRenderData` helper returns `totalOrgs`; all 3 route handlers call this helper |
| `app/assets/sass/_v3.scss` | Half-doughnut and big-stat CSS classes | VERIFIED | All 8 expected classes present at lines 709–820 |
| `app/views/v3/mvp/coc/includes/progress-dashboard-charts.njk` | Reusable half-doughnut chart include | VERIFIED | 65 lines, full implementation with conic-gradient and division guard |
| `app/views/v3/mvp/coc/includes/progress-dashboard-stats.njk` | Reusable big-stat include | VERIFIED | 46 lines, full implementation with `v3-big-stat__number` and coloured card headers |
| `app/views/v3/mvp/coc/certificates--charts.njk` | Half-doughnut variant of certificates page | VERIFIED | Variant comment block present; `include "v3/mvp/coc/includes/progress-dashboard-charts.njk"` at line 34 |
| `app/views/v3/mvp/coc/certificates--stats.njk` | Big-stats variant of certificates page | VERIFIED | Variant comment block present; `include "v3/mvp/coc/includes/progress-dashboard-stats.njk"` at line 34 |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `app/views/v3/mvp/coc/certificates--charts.njk` | `progress-dashboard-charts.njk` | `{% include %}` | WIRED | Line 34: `{% include "v3/mvp/coc/includes/progress-dashboard-charts.njk" %}` |
| `app/views/v3/mvp/coc/certificates--stats.njk` | `progress-dashboard-stats.njk` | `{% include %}` | WIRED | Line 34: `{% include "v3/mvp/coc/includes/progress-dashboard-stats.njk" %}` |
| `progress-dashboard-charts.njk` | `_v3.scss` | CSS class names | WIRED | Uses `v3-half-doughnut`, `v3-half-doughnut__arc`, `v3-half-doughnut__cutout`, `v3-half-doughnut__value`, `v3-half-doughnut__count`, `v3-progress-label`, `v3-progress-dashboard`, `v3-progress-card` — all defined in `_v3.scss` |
| `app/routes/v3/mvp-coc.js` | templates | `totalOrgs` render variable | WIRED | `getCertificatesRenderData` returns `totalOrgs`; called by all 3 route handlers at lines 228, 236, 244 |

---

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|-------------------|--------|
| `progress-dashboard-charts.njk` | `submittedCount`, `notSubmittedCount`, `acceptedCount`, `cancelledCount`, `totalOrgs` | `getCertificatesRenderData` — filters `enrichCertificates()` output which reads `certificates.json` and applies session status overrides | Yes — live filter on ~500-org dataset with session override support | FLOWING |
| `progress-dashboard-stats.njk` | Same | Same | Yes | FLOWING |

---

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Node module exports | N/A | This is a Nunjucks/Express prototype — no importable modules to test | SKIP |
| Route handler exists at correct paths | `grep "router.get.*certificates--charts\|router.get.*certificates--stats" app/routes/v3/mvp-coc.js` | Both handlers found at lines 235, 243 | PASS |
| No `<script>` or `<canvas>` in chart includes | `grep "script\|canvas" includes/progress-dashboard-charts.njk` | No matches | PASS |
| Conic-gradient present with correct rotation | `grep "conic-gradient(from 0.75turn"` | Found 4 times in charts include | PASS |

---

### Requirements Coverage

The ROADMAP.md references requirement IDs DASH-01 through DASH-06 for Phase 26. These IDs do **not appear in the current `REQUIREMENTS.md`** (which covers the CoC MVP increment). The DASH-01 through DASH-06 namespace is already used by v2.0 milestone requirements (personal task dashboard) defined in `.planning/milestones/v2.0-REQUIREMENTS.md`.

**Finding:** The DASH-01 to DASH-06 IDs in ROADMAP.md appear to be freshly assigned identifiers for the Phase 26 feature set, but they were never formally added to `REQUIREMENTS.md`. This is an ID namespace collision and a documentation gap — the requirements exist implicitly in the plans and CONTEXT file, but are not traceable via the canonical requirements document.

| Requirement | Source | Description (derived from ROADMAP/PLAN context) | Status | Evidence |
|-------------|--------|------------------------------------------------|--------|----------|
| DASH-01 | ROADMAP.md Phase 26 / 26-01-PLAN | Route provides `totalOrgs` denominator for dashboard | SATISFIED | `getCertificatesRenderData` calculates and returns `totalOrgs` |
| DASH-02 | ROADMAP.md Phase 26 / 26-01-PLAN | SCSS half-doughnut classes via conic-gradient | SATISFIED | `.v3-half-doughnut` classes at lines 750–794 |
| DASH-03 | ROADMAP.md Phase 26 / 26-01-PLAN | SCSS big-stat classes for stats variant | SATISFIED | `.v3-big-stat__number`, `.v3-big-stat__denominator` at lines 797–812 |
| DASH-04 | ROADMAP.md Phase 26 / 26-01-PLAN | Reusable Nunjucks includes for charts and stats | SATISFIED | Both `progress-dashboard-charts.njk` and `progress-dashboard-stats.njk` exist and are substantive |
| DASH-05 | ROADMAP.md Phase 26 / 26-02-PLAN | Charts variant page at `certificates--charts` URL | SATISFIED | `certificates--charts.njk` with route handler at line 235 |
| DASH-06 | ROADMAP.md Phase 26 / 26-02-PLAN | Stats variant page at `certificates--stats` URL | SATISFIED | `certificates--stats.njk` with route handler at line 243 |

**DASH-01 to DASH-06 ID collision note:** The IDs listed above are inferred from plan content. They should be formally added to `REQUIREMENTS.md` with descriptions to avoid confusion with v2.0-era IDs of the same name.

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `progress-dashboard-charts.njk` | 19 | Label reads "Submitted" rather than "Awaiting review" as specified in PLAN and CONTEXT D-08 | Info | Both names refer to the same tab. "Submitted" matches the tab label. Cosmetic inconsistency with plan text, no functional impact |
| `progress-dashboard-stats.njk` | — | `v3-big-stat__denominator` class defined in SCSS but not used in the stats include — total context is shown instead as a paragraph ("N organisations expected to submit...") above the grid | Info | Design was iterated after visual review (commit `8c405ca`). Denominator class exists but is unused — not a blocker, but the class can be removed if it stays unused |
| `progress-dashboard-stats.njk` | — | `v3-big-stat__number` has no inline colour — plan specified `style="color: {{ colour }};"` | Info | Deliberately removed in post-visual-review refinement; colour is now conveyed via coloured header band on each card. No functional gap |
| `app/assets/sass/_v3.scss` | 709 | `.v3-progress-dashboard` has `padding: 0` — plan specified `background-color: govuk-colour("light-grey"); padding: govuk-spacing(4)` | Info | Intentional design change in commit `8c405ca` — replaced grey panel with bordered cards. No functional gap |

All anti-patterns are Info severity only. The post-visual-review refinement commit (`8c405ca`) accounts for all deviations from the initial plan spec — the deviations are intentional design improvements made after human review.

---

### Human Verification Required

#### 1. Half-doughnut arc rendering

**Test:** Visit `http://localhost:3000/v3/mvp/coc/certificates--charts`
**Expected:** 4 bordered cards in 2x2 grid. Each card shows a semicircular arc (half-doughnut) with percentage text inside the arc, "X of Y" count below, and category label (Submitted, Not submitted, Accepted, Cancelled) underneath. Arc colour should be grey / blue / green / red respectively.
**Why human:** CSS `conic-gradient` rendering of semicircular shapes cannot be verified without a browser render engine.

#### 2. Stats variant big numbers

**Test:** Visit `http://localhost:3000/v3/mvp/coc/certificates--stats`
**Expected:** 4 bordered cards in 2x2 grid with coloured header bands (grey/blue/green/red labels). Each card shows a large bold number. A context line ("N organisations expected to submit a certificate of compliance") appears above the grid.
**Why human:** Font size rendering and card layout balance require visual check.

#### 3. Accept/cancel count update on variant pages

**Test:** From `certificates--charts`, open a submitted certificate, accept it, return to the charts page via the back link or confirmation redirect.
**Expected:** The "Submitted" arc count decreases by 1, the "Accepted" arc count increases by 1, and the percentages update accordingly.
**Why human:** Requires live prototype interaction with session state mutation — cannot replicate in static grep analysis.

---

### Gaps Summary

No gaps found. All automated must-haves are verified. The three items above require human testing before the phase can be considered fully complete, per the checkpoint:human-verify task defined in 26-02-PLAN.md.

The DASH-01 to DASH-06 requirement IDs referenced in the ROADMAP.md are not present in `REQUIREMENTS.md` — this is a documentation gap that should be resolved by adding the 6 DASH-* entries with clear descriptions to `REQUIREMENTS.md` so they can be traced independently from the v2.0-era IDs of the same name.

---

_Verified: 2026-03-27_
_Verifier: Claude (gsd-verifier)_
