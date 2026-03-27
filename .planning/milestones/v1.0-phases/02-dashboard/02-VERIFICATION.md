---
phase: 02-dashboard
verified: 2026-02-24T00:00:00Z
status: passed
score: 9/9 must-haves verified
re_verification: true
---

# Phase 02: Dashboard Verification Report

**Phase Goal:** Regulators land on a single page showing all their pending work grouped by type, sorted by urgency, with counts and SLA indicators
**Verified:** 2026-02-24
**Status:** passed
**Re-verification:** Yes — updated after post-execution design refinements

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | User sees a dashboard page at /v2/dashboard with tasks grouped into type sections | VERIFIED | `dashboard.js` registers GET `/dashboard`, renders `v2/dashboard` with `grouped` object keyed by taskType; sections for registration, packaging-data, approved-person displayed as stacked full-width sections with headings |
| 2 | Each section uses tabs to organise tasks by category or urgency | VERIFIED | `dashboard.njk` renders manual `govuk-tabs` markup per section; registration/packaging-data use category tabs (Direct producer, Compliance scheme, Mid-year changes); approved-person uses SLA tier tabs (Overdue, Approaching SLA, On track) |
| 3 | Tasks displayed as table rows showing org name link, reference, type, submission date, and days waiting | VERIFIED | `dashboard.njk` uses `govukTable` with head columns [Organisation, Reference, Type, Submitted, Waiting]; org name rendered as `govuk-link` with detail page href |
| 4 | Dashboard header shows infographic-style workload summary with per-type counts and anchor links | VERIFIED | `dashboard.njk` renders `.v2-dashboard-summary` with large numbers (govuk-font size 48 bold) and anchor link bylines to each section on grey background |
| 5 | Tasks within each group appear in priority order (overdue first, then approaching SLA, then on track) | VERIFIED | `buildTaskList()` calls `sortByUrgency()` before returning; `groupTasks()` uses a plain for-loop preserving that order; test "preserves priority sort order within each group" passes |
| 6 | User can click an org name in any table to arrive at a detail page for that task | VERIFIED | Table rows contain `<a>` linking to `/v2/{taskType}/details?ref={refNumber}`; four GET detail routes exist in `dashboard.js` |
| 7 | Each detail page shows org name, reference number, and task type | VERIFIED | All four detail templates use `govukSummaryList` with Reference and Task type rows, and `<h1>` for org name |
| 8 | Each detail page has a back link returning to the dashboard | VERIFIED | All four templates set `showBackLink = true`, `backLinkHref = "/v2/dashboard"`, `backLinkText = "Back to dashboard"` |
| 9 | Detail pages exist for all four task types | VERIFIED | All four files confirmed on disk, each 46–50 lines with substantive summary list content |

**Score:** 9/9 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `tests/routes/dashboard.test.js` | Unit tests for groupTasks (min 40 lines) | VERIFIED | 110 lines; 7 passing tests covering grouping, sort preservation, counts, empty input, date formatting, null date fallback, byTier sub-grouping |
| `app/routes/v2/dashboard.js` | Dashboard route handler exporting registerDashboardRoutes and groupTasks | VERIFIED | 163 lines; exports `{ registerDashboardRoutes, groupTasks }`; groupTasks produces byTier and byCategory sub-groups; category assignment for registration/packaging-data |
| `app/views/v2/dashboard.njk` | Dashboard template with tabbed sections | VERIFIED | 112 lines; infographic summary, stacked sections, category/tier tab logic, taskTable macro, govukTable rendering |
| `app/assets/sass/_v2.scss` | Dashboard summary styles | VERIFIED | 31 lines; `.v2-dashboard-summary` with flex layout, large numbers, grey background, anchor link labels |
| `app/views/v2/registration/details.njk` | Registration detail placeholder (min 15 lines) | VERIFIED | 50 lines; summary list with Reference, Task type, Producer type, Status, Days waiting; back link |
| `app/views/v2/packaging-data/details.njk` | Packaging data detail placeholder (min 15 lines) | VERIFIED | 50 lines; same pattern with Producer type row |
| `app/views/v2/approved-person/details.njk` | Approved person detail placeholder (min 15 lines) | VERIFIED | 50 lines; includes Person name row; back link |
| `app/views/v2/org-details/details.njk` | Org details detail placeholder (min 15 lines) | VERIFIED | 46 lines; standard summary list; back link |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| DASH-01 | 02-01-PLAN.md | User sees personal dashboard showing tasks grouped by type with counts | SATISFIED | Dashboard groups tasks by taskType into labelled sections; infographic summary shows per-type counts with anchor links |
| DASH-02 | 02-01-PLAN.md | Tasks ordered by priority (oldest/most urgent first) | SATISFIED | `buildTaskList` calls `sortByUrgency`; `groupTasks` preserves order; test passes |
| DASH-03 | 02-01-PLAN.md | Each task shows SLA/age indicator with colour-coded tag and days waiting | SATISFIED | Tab labels include `govukTag` with tier colours (red/yellow/blue) for approved-person; table rows show days waiting; registration/packaging-data use category tags (purple/turquoise/orange) |
| DASH-04 | 02-01-PLAN.md | Dashboard header shows task counts per type as workload summary | SATISFIED | Infographic summary with large numbers per type and anchor link bylines |
| TASK-01 | 02-02-PLAN.md | User can click through to a detail page for any task type | SATISFIED | Table rows link to `/v2/{taskType}/details?ref=...`; four detail routes and templates exist |

---

### Human Verification Required

#### 1. Visual layout of infographic summary
**Test:** Open `/v2/dashboard` and check the summary area at the top.
**Expected:** Large numbers displayed prominently with section name anchor links underneath, on a light grey background, distributed evenly across the width.

#### 2. Tab functionality and coloured tags
**Test:** Click through tabs in each section.
**Expected:** Registration/packaging-data sections show Direct producer (purple), Compliance scheme (turquoise), Mid-year changes (orange) tabs. Approved persons shows Overdue (red), Approaching SLA (yellow), On track (blue) tabs. Tab switching works correctly.

#### 3. Click-through navigation from table to detail page
**Test:** Click an organisation name link in any table row from each section.
**Expected:** Browser navigates to the correct detail page showing correct data. Back link returns to dashboard.

#### 4. Approved person personId disambiguation
**Test:** If multiple approved person tasks share a refNumber, click each.
**Expected:** Each lands on the correct detail page showing the correct person name.

---

### Summary

All nine observable truths verified. All artifacts exist and are substantive. All five requirements satisfied. The design was significantly refined post-execution through iterative feedback: card layout replaced with tabbed tables, infographic summary added, and category-based tabs introduced for registration/packaging-data sections. Full test suite passes (28 tests across 2 suites).

---

_Verified: 2026-02-24_
_Verifier: Claude (gsd-verifier)_
_Re-verified after design refinements_
