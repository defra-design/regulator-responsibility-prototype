---
phase: 31-team-lead-dashboard
plan: 05
subsystem: ui
tags: [nunjucks, casework, team-lead, govuk-table, filtered-list, drill-down, deep-link]

requires:
  - phase: 31-01
    provides: getCasesData(req) builder — filters buildAllCases() by ?process=/?severity=/?split=, enriches each row with assigneeName + openHref, passes activeNav='cases'
  - phase: 31-02
    provides: casework-shell.njk (included with Cases active) + the do-next-list.njk column conventions mirrored here (6-column .push() table, separate severity/assignee columns)
provides:
  - app/views/v3/caseworking/casework/cases.njk — the lightweight filtered case list every dashboard figure drills into; the spine Phase 33 evolves into the full caseworker queue
affects: [33]

tech-stack:
  added: []
  patterns:
    - Lightweight filtered list view (D-04) — renders the pre-filtered subset getCasesData() returns; no my-work/pool split, no full sort UI
    - Drill-down target — dashboard ?process=/?severity=/?split= links land here pre-filtered; each row deep-links OUT to org-single-view-poc, never importing it
    - Severity tag (govukTag) and assignee in SEPARATE columns (D-02), mirrored from the do-next-list 6-column pattern
    - govukTable rows built with the .push() pattern (Nunjucks has no array map/filter)

key-files:
  created:
    - app/views/v3/caseworking/casework/cases.njk
  modified: []

key-decisions:
  - "Consumed the FLATTENED getCasesData() shape (case.headlineReason, case.tag, case.openHref, case.process) rather than the plan's idealised case.signals[0].* — the Wave 1 builder pre-flattens these (same reconciliation 31-02 made)"
  - "Open link uses the pre-built case.openHref (/v3/caseworking/org-single-view-poc?org=<orgId>, post-restructure path), matching do-next-list and the live route, not the plan prose's pre-restructure /v3/org-single-view-poc?org="
  - "Auto-approvable cases (case.tag null) render a green [Auto-approved] govukTag in the severity column per the plan action; flagged cases always show their red/amber tag"

patterns-established:
  - "cases.njk: the lightweight filtered spine — extends the v3 layout, wraps in .casework, includes casework-shell with Cases active, renders a 6-column govukTable of the pre-filtered subset, caps at 25 with a truncation hint, and shows an active-filter summary + empty state"

requirements-completed: [DASH-04, DASH-06]

duration: 4min
completed: 2026-06-18
---

# Phase 31 Plan 05: Filtered case list view Summary

**A lightweight filtered case list (`cases.njk`) that every dashboard figure drills into — a 6-column govukTable of the pre-filtered case subset, with severity and assignee in separate columns (D-02) and each row deep-linking OUT to the org single view; the spine Phase 33 grows into the full caseworker queue (D-04).**

## Performance

- **Duration:** 4 min
- **Started:** 2026-06-18
- **Completed:** 2026-06-18
- **Tasks:** 1
- **Files modified:** 1 (created)

## Accomplishments

- `cases.njk` — extends `layouts/v3.njk`, wraps in `.casework`, and renders the filtered subset `getCasesData()` returns. A `govukBackLink` returns to `/v3/caseworking/casework/dashboard`; the casework-shell nav is included with **Cases active** (driven by the `activeNav='cases'` flag from the route).
- **Subject-describing caption** that reflects the active filter — `[Flagged cases]` / `[Auto-approved cases]` / `[<process> cases]` / `[Cases — <severity> severity]` / `[All cases]` — never the persona (CLAUDE.md "Page sub-captions"). All bracketed placeholders.
- **6-column govukTable** (Producer, Process, Reason, Severity, Assigned to, Action) built with the `.push()` pattern. Severity (`govukTag`) and assignee sit in **separate adjacent columns** — never merged (D-02). Each row's `[Open]` link deep-links OUT via the pre-built `case.openHref` to `/v3/caseworking/org-single-view-poc?org=<orgId>`.
- **Active-filter summary** — a `govukInsetText` block showing `[Showing cases filtered by: <value>]` with a `[Clear filter]` `govuk-link` back to the unfiltered list, rendered only when a filter is set (light affordance per D-04).
- **25-cap + truncation hint** — `cases.slice(0, 25)` with a `[Showing 25 of N cases]` hint when the list exceeds 25 (prototype UI defaults; the unfiltered 160 truncates, the 11-flagged list does not).
- **Empty state** — `govukInsetText` "[No cases match the current filter]" when no cases match (e.g. `?process=nonexistent&split=flagged`).
- All copy is bracketed placeholder tokens; no `{% from %}` imports; no CoC/allocation/`mr3-` references.

## Task Commits

Each task was committed atomically:

1. **Task 1: Create cases.njk (lightweight filtered case list)** — `4b3340f` (feat)

**Plan metadata:** committed with this SUMMARY (docs)

## Files Created/Modified

- `app/views/v3/caseworking/casework/cases.njk` — the filtered case list view: subject caption, casework-shell nav (Cases active), active-filter summary, 25-capped 6-column govukTable with separate severity/assignee columns and org-single-view deep-links, empty state.

## Decisions Made

- **Consumed the real flattened builder shape, not the plan's idealised one.** The plan's `<interfaces>`/`<action>` describe each case as `{ signals[0].title, signals[0].tag, orgId }`, but the live `getCasesData()` (Plan 31-01) pre-flattens each row to `{ orgName, orgId, process, processLabel, period, headlineReason, tag: {label, tagClass}|null, severity, flagged, assigneeName, openHref }`. The view reads `case.headlineReason`, `case.tag`, `case.process`, and `case.openHref` directly — rendering against the idealised nested shape would have produced blank cells. This is the identical reconciliation Plan 31-02 made and STATE ratified.
- **Open link uses the pre-built `case.openHref`** (post-restructure `/v3/caseworking/org-single-view-poc?org=<orgId>`), matching the do-next-list include and the live route — not the plan prose's pre-restructure `/v3/org-single-view-poc?org=`. The plan's `key_links` regex `org-single-view-poc\?org=` is still satisfied (11 matches in the flagged view), and the target loads HTTP 200.
- **Green `[Auto-approved]` tag for tag-less cases.** Per the plan action's column-4 spec, an auto-approvable case (`case.tag` null) renders a green `[Auto-approved]` govukTag in the severity column; flagged cases always render their `red`/`yellow` tag. Verified: the flagged view shows 7 red + 4 yellow severity tags and zero green inside the table body.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Consumed the flattened `getCasesData()` shape instead of the plan's idealised `case.signals[0].*` shape**
- **Found during:** Task 1 (cases.njk)
- **Issue:** The plan's `<interfaces>` and `<action>` reference `case.signals[0].title`, `case.signals[0].tag.label`, and `case.signals[0].tag.tagClass`, but the live Wave 1 builder (`getCasesData()`, app/routes/v3/casework.js) emits pre-flattened fields: `headlineReason`, `tag` (= `signals[0].tag` or null), and a fully-built `openHref` string. There is no `signals` array on the enriched row — reading `case.signals[0].*` would render empty cells.
- **Fix:** Read `case.headlineReason` (with `[No signal]` fallback), `case.tag` (with a green `[Auto-approved]` fallback when null), `case.process`, and `case.openHref` directly.
- **Files modified:** app/views/v3/caseworking/casework/cases.njk
- **Verification:** Live route probes — unfiltered 25 rows (160 capped, truncation hint shown), `?split=flagged` exactly 11 rows (7 red + 4 yellow severity tags, 0 green in table body), `?process=packaging` packaging-only (25 capped), empty state on `?process=nonexistent&split=flagged`. All 11 flagged rows carry the `org-single-view-poc?org=` deep-link; the target loads HTTP 200.
- **Committed in:** `4b3340f` (Task 1 commit)

**2. [Rule 3 - Blocking] Used the pre-built `case.openHref` (post-restructure path) instead of constructing `/v3/org-single-view-poc?org=` inline**
- **Found during:** Task 1 (cases.njk)
- **Issue:** The plan prose and `<action>` build the open link as `/v3/org-single-view-poc?org=<orgId>`, but the repo restructure moved the target and the live builder pre-builds `case.openHref` = `/v3/caseworking/org-single-view-poc?org=<orgId>`. Hard-coding the pre-restructure path would 404.
- **Fix:** Used `{{ case.openHref }}` directly (matching the do-next-list include).
- **Files modified:** app/views/v3/caseworking/casework/cases.njk
- **Verification:** Deep-link target `/v3/caseworking/org-single-view-poc?org=200303` loads HTTP 200; the plan's `key_links` pattern `org-single-view-poc\?org=` matches (11 occurrences in the rendered flagged view).
- **Committed in:** `4b3340f` (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (both Rule 3 - blocking; both data/path reconciliations to the live Wave 1 output, identical to Plan 31-02's reconciliations and ratified in STATE).
**Impact on plan:** Both reconciliations are necessary for the view to render against real route data and for the deep-link to resolve. All must_haves, key_links, and acceptance criteria are satisfied (HTTP 200, ?split=flagged = 11 rows, ?process=packaging filtered, separate severity/assignee columns, org-single-view deep-link, active-filter summary + clear link, empty state, truncation hint, casework-shell with Cases active, all-placeholder copy). No scope creep.

## Threat Surface Scan

No new security-relevant surface introduced. The one trust boundary (URL query params echoed in the filter summary) is mitigated by Nunjucks auto-escaping, which is on by default in Prototype Kit v13 — the filter summary uses `{{ filterProcess or filterSeverity or filterSplit }}` with no `| safe`, so values are escaped. The `govukInsetText` HTML wrapper for the clear-filter link interpolates only those same auto-escaped param values plus a static href. T-31-05-01 (XSS) mitigated; T-31-05-02 (orgId disclosure) and T-31-SC (no installs) accepted per the plan's threat model. No threat flags.

## Issues Encountered

None — the only friction was the data-shape reconciliation, handled via Rule 3 (deviations above), consistent with how Plans 31-02/03/04 reconciled the same flattened builder output.

## Known Stubs

None that block the plan goal. All copy is intentionally bracketed-placeholder per CLAUDE.md (the content designer fills these later) — not a data stub: every cell is wired to live `getCasesData()` data (real orgName, process, headline reason, severity tag, assignee, deep-link). The page is fully demoable today.

## Self-Check: PASSED

- FOUND: app/views/v3/caseworking/casework/cases.njk
- FOUND commit: 4b3340f (Task 1)
- OK: file created under app/views/v3/caseworking/casework/ (NOT the old app/views/v3/casework/ path)
- OK: GET /v3/caseworking/casework/cases returns HTTP 200; ?split=flagged = 11 rows; ?process=packaging filtered; empty state renders

## Next Phase Readiness

- `cases.njk` is the lightweight spine Phase 33 evolves into the full caseworker queue (my-work/pool split, full filter/sort, empty/just-actioned states) — D-04. The 6-column table, separate severity/assignee columns, and deep-link-out pattern carry forward.
- Phase 31 (team-lead dashboard) is now complete: route/data foundation (31-01), shared includes (31-02), Variant A cards (31-03), Variant B doughnut (31-04), and this filtered case list (31-05). Every dashboard figure now drills into a real, demoable filtered list.
- No blockers.

---
*Phase: 31-team-lead-dashboard*
*Completed: 2026-06-18*
