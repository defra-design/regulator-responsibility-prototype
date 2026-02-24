---
phase: 02-dashboard
verified: 2026-02-24T00:00:00Z
status: passed
score: 9/9 must-haves verified
re_verification: false
---

# Phase 02: Dashboard Verification Report

**Phase Goal:** Regulators land on a single page showing all their pending work grouped by type, sorted by urgency, with counts and SLA indicators
**Verified:** 2026-02-24
**Status:** passed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | User sees a dashboard page at /v2/dashboard with tasks grouped into four type sections | VERIFIED | `app/routes/v2/dashboard.js` registers GET `/dashboard`, renders `v2/dashboard` with `grouped` object keyed by taskType; four TYPE_LABELS defined for registration, packaging-data, approved-person, org-details |
| 2 | Each group heading shows a count badge with the number of pending tasks in that group | VERIFIED | `dashboard.njk` lines 46–49: `govukTag({ text: group.tasks \| length \| string, classes: "govuk-tag--grey govuk-!-margin-left-2" })` rendered next to each `<h2>` |
| 3 | Tasks displayed as bordered cards showing org name, reference, urgency tag, days waiting, submission date, and task type label | VERIFIED | `task-card.njk` renders `.v2-task-card` with org name link, `govukTag` for priority, refNumber, typeLabel, submissionDateFormatted, daysWaiting — all substantive (22 lines, no stubs) |
| 4 | Dashboard header shows a personalised greeting and total pending count plus per-type counts | VERIFIED | `dashboard.njk` line 16: `Your tasks, {{ userName }}`; lines 24–37: `You have {{ totalCount }} pending tasks` plus per-type summary built from `typeCounts` loop |
| 5 | Tasks within each group appear in priority order (overdue first, then approaching SLA, then on track) | VERIFIED | `buildTaskList()` in `case-management.js` calls `sortByUrgency()` before returning; `groupTasks()` uses a plain for-loop preserving that order; test "preserves priority sort order within each group" passes |
| 6 | User can click an org name on any task card and arrive at a detail page for that task | VERIFIED | `task-card.njk` constructs `detailHref` as `/v2/{taskType}/details?ref={refNumber}`; four GET detail routes exist in `dashboard.js` looking up tasks by ref and taskType |
| 7 | Each detail page shows org name, reference number, and task type | VERIFIED | All four detail templates (`registration/details.njk`, `packaging-data/details.njk`, `approved-person/details.njk`, `org-details/details.njk`) use `govukSummaryList` with Reference and Task type rows, and `<h1>` for org name |
| 8 | Each detail page has a back link returning to the dashboard | VERIFIED | All four templates set `showBackLink = true`, `backLinkHref = "/v2/dashboard"`, `backLinkText = "Back to dashboard"` in `beforeContent` block |
| 9 | Detail pages exist for all four task types | VERIFIED | All four files confirmed on disk, each 46–50 lines with substantive summary list content |

**Score:** 9/9 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `tests/routes/dashboard.test.js` | Unit tests for groupTasks (min 40 lines) | VERIFIED | 111 lines; 6 passing tests covering grouping, sort preservation, counts, empty input, date formatting, null date fallback |
| `app/routes/v2/dashboard.js` | Dashboard route handler exporting registerDashboardRoutes and groupTasks | VERIFIED | 155 lines; exports `{ registerDashboardRoutes, groupTasks }`; imports `loadSubmissions` and `buildTaskList`; four detail routes co-located |
| `app/views/v2/dashboard.njk` | Dashboard template with 2x2 grid (min 40 lines) | VERIFIED | 64 lines; full grid layout, workload summary, task group loop, count badge, empty state |
| `app/views/v2/includes/task-card.njk` | Reusable task card include (min 10 lines) | VERIFIED | 22 lines; org name link, govukTag urgency, refNumber, typeLabel, submissionDateFormatted, daysWaiting, conditional personName |
| `app/assets/sass/_v2.scss` | Card and grid styling containing v2-task-card | VERIFIED | 28 lines; `.v2-task-card` with border, padding, flex header; `.v2-dashboard-summary` spacing; uses `govuk-spacing()` and `$govuk-border-colour` |
| `app/routes/v2/index.js` | Registers dashboard routes | VERIFIED | Requires `./dashboard`, calls `registerDashboardRoutes(router)` |
| `app/views/v2/regulator-index.njk` | Contains link to dashboard | VERIFIED | `govukButton` with `href: "/v2/dashboard"` and `isStartButton: true` |
| `app/views/v2/registration/details.njk` | Registration detail placeholder (min 15 lines) | VERIFIED | 50 lines; summary list with Reference, Task type, Producer type, Status, Days waiting; back link; Phase 4 inset note |
| `app/views/v2/packaging-data/details.njk` | Packaging data detail placeholder (min 15 lines) | VERIFIED | 50 lines; same pattern with Producer type row |
| `app/views/v2/approved-person/details.njk` | Approved person detail placeholder (min 15 lines) | VERIFIED | 50 lines; includes Person name row; back link |
| `app/views/v2/org-details/details.njk` | Org details detail placeholder (min 15 lines) | VERIFIED | 46 lines; standard summary list; back link |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `app/routes/v2/dashboard.js` | `app/lib/case-management.js` | `buildTaskList()` call | WIRED | Line 14: `const { buildTaskList } = require('../../lib/case-management')`; called at line 81 inside GET `/dashboard` route |
| `app/routes/v2/dashboard.js` | `app/data/data-loader.js` | `loadSubmissions()` call | WIRED | Line 13: `const { loadSubmissions } = require('../../data/data-loader')`; called at line 80 and in each detail route |
| `app/views/v2/dashboard.njk` | `app/views/v2/includes/task-card.njk` | Nunjucks include inside task loop | WIRED | Line 53: `{% include "v2/includes/task-card.njk" %}` inside `{% for task in group.tasks %}` |
| `app/routes/v2/index.js` | `app/routes/v2/dashboard.js` | Route registration | WIRED | Lines 4–5: `const { registerDashboardRoutes } = require('./dashboard')` then `registerDashboardRoutes(router)` |
| `app/views/v2/includes/task-card.njk` | `app/views/v2/registration/details.njk` | Link href with ref query parameter | WIRED | Line 1 of task-card.njk: `detailHref = "/v2/" ~ task.taskType ~ "/details?ref=" ~ task.refNumber`; used as link href on line 4 |
| `app/routes/v2/dashboard.js` | `app/views/v2/registration/details.njk` (and other 3 types) | Detail routes render templates | WIRED | Four GET routes at lines 100–151 call `res.render('v2/{taskType}/details', { task })` |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| DASH-01 | 02-01-PLAN.md | User sees personal dashboard showing tasks grouped by type as cards with counts | SATISFIED | Dashboard at /v2/dashboard groups tasks by taskType into four labelled sections with count badges; confirmed by test "groups tasks by taskType with correct labels (DASH-01)" |
| DASH-02 | 02-01-PLAN.md | Tasks ordered by priority (oldest/most urgent first) | SATISFIED | `buildTaskList` calls `sortByUrgency` (overdue > approaching > on-track, then by daysWaiting desc); `groupTasks` preserves that order via for-loop; test "preserves priority sort order" passes |
| DASH-03 | 02-01-PLAN.md | Each task shows SLA/age indicator with colour-coded tag (red/yellow/blue) and days waiting text | SATISFIED | `task-card.njk` renders `govukTag({ text: task.priority.label, classes: "govuk-tag--" ~ task.priority.colour })` and `{{ task.daysWaiting }} days waiting`; priority is computed in `buildTaskList` with three tiers and correct colours |
| DASH-04 | 02-01-PLAN.md | Dashboard header shows total pending task counts per type as workload summary | SATISFIED | `dashboard.njk` shows `totalCount` and builds per-type summary from `typeCounts` loop; test "returns correct summary counts (DASH-04)" passes |
| TASK-01 | 02-02-PLAN.md | User can click through from dashboard or org view to a detail page for any task type | SATISFIED | Four GET detail routes in `dashboard.js`; task-card links to `/v2/{taskType}/details?ref=...`; all four detail templates exist with summary list content and back-to-dashboard link |

No orphaned requirements found — all five IDs claimed across the two plans are implemented and verified.

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `app/routes/v2/dashboard.js` | 84 | `TODO: Phase 5 will make userName dynamic` | Info | Intentional deferral; hardcoded `'Sarah'` is appropriate for prototype stage |
| `app/views/v2/*/details.njk` (all four) | 44–45 | `govukInsetText` noting Phase 4 will add full content | Info | These are intentional scaffolds per Plan 02 objective; templates are substantive (summary list, back link, page title all present) |

No blockers or warnings. Both items are explicitly planned deferrals documented in the PLAN and SUMMARY files.

---

### Human Verification Required

#### 1. Visual layout and responsiveness of dashboard

**Test:** Open `/v2/dashboard` in a browser at desktop width (1280px) and then at mobile width (375px).
**Expected:** Tasks appear in a 2x2 grid on desktop (two columns of `govuk-grid-column-one-half`); columns stack vertically on mobile. Bordered task cards are visually distinct.
**Why human:** CSS layout and responsive behaviour cannot be verified by file inspection alone.

#### 2. Urgency tag colours render correctly

**Test:** On the dashboard, identify task cards for overdue, approaching, and on-track tasks.
**Expected:** Overdue tasks show a red tag (`govuk-tag--red`), approaching tasks show a yellow tag (`govuk-tag--yellow`), on-track tasks show a blue tag (`govuk-tag--blue`).
**Why human:** Tag colour class application to GOV.UK Tag component requires visual confirmation.

#### 3. Click-through navigation from task card to detail page

**Test:** Click an organisation name link on any task card from each of the four task type groups.
**Expected:** Browser navigates to the correct detail page for that task type (e.g. `/v2/registration/details?ref=...`), showing the correct org name, reference, and task type in the summary list. The "Back to dashboard" back link returns to `/v2/dashboard`.
**Why human:** Navigation flow and correct data binding on the detail page requires live prototype testing.

#### 4. Approved person personId disambiguation

**Test:** If there are multiple approved person tasks with the same refNumber, click each one from the dashboard.
**Expected:** Each click lands on the correct approved person detail page showing the correct `personName`.
**Why human:** Requires checking data in `submissions.json` to find a case with multiple persons under the same ref, then verifying the personId query parameter routes correctly.

---

### Summary

All nine observable truths are verified. All artifacts exist, are substantive (no empty or placeholder implementations in the critical path), and are fully wired together. All five requirements (DASH-01 through DASH-04, TASK-01) are satisfied with implementation evidence. The full test suite passes (27 tests across 2 suites). The two anti-pattern items noted are intentional, plan-documented deferrals, not quality issues.

Four items are flagged for human verification — these are visual/interactive behaviours that cannot be confirmed by static analysis.

---

_Verified: 2026-02-24_
_Verifier: Claude (gsd-verifier)_
