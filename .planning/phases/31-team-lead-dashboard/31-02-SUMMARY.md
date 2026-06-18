---
phase: 31-team-lead-dashboard
plan: 02
subsystem: ui
tags: [nunjucks, includes, dashboard, casework, team-lead, moj-sub-navigation, govuk-table]

requires:
  - phase: 31-01
    provides: getDashboardData(req) builder emitting doNext (enriched), caseworkers workload array, activeNav — the data shapes these includes consume
provides:
  - app/views/v3/caseworking/casework/includes/casework-shell.njk (header + Dashboard/Cases nav; reused by Phase 33)
  - app/views/v3/caseworking/casework/includes/do-next-list.njk (shared top-5 do-next table)
  - app/views/v3/caseworking/casework/includes/workload-panel.njk (per-caseworker workload table)
affects: [31-03, 31-04, 31-05, 33]

tech-stack:
  added: []
  patterns:
    - Shared standalone includes so both dashboard variants {% include %} them and cannot drift (D-06)
    - moj-sub-navigation with conditional aria-current=page driven by an activeNav flag
    - govukTable rows built with the .push() pattern (Nunjucks has no array map/filter)
    - Assignee (allocation state) rendered in its own column, never merged into the severity tag (D-02)

key-files:
  created:
    - app/views/v3/caseworking/casework/includes/casework-shell.njk
    - app/views/v3/caseworking/casework/includes/do-next-list.njk
    - app/views/v3/caseworking/casework/includes/workload-panel.njk
  modified: []

key-decisions:
  - "Consumed the actual flattened builder shape (case.headlineReason, case.tag, case.openHref) rather than the plan's idealised case.signals[0].* shape — the real getDashboardData() output pre-flattens these"
  - "Nav/open hrefs use /{{ version }}/caseworking/casework/... and the pre-built case.openHref (post-restructure path), matching the live Wave 1 routes and the plan's key_links field"

patterns-established:
  - "casework-shell: minimal two-item nav (Dashboard / Cases), self-contained for Phase 33 reuse (D-09)"
  - "do-next/workload includes are variant-agnostic — included identically below both dashboard headline blocks"

requirements-completed: [DASH-03, DASH-06]

duration: 5min
completed: 2026-06-18
---

# Phase 31 Plan 02: Shared dashboard includes Summary

**Three standalone Nunjucks includes — a minimal casework shell (header + Dashboard/Cases nav), the top-5 do-next table, and the per-caseworker workload table — that both dashboard variants share so they cannot drift (D-06).**

## Performance

- **Duration:** 5 min
- **Started:** 2026-06-18
- **Completed:** 2026-06-18
- **Tasks:** 2
- **Files modified:** 3 (all created)

## Accomplishments

- `casework-shell.njk` — a lightweight `govuk-caption-xl` header plus a two-item `moj-sub-navigation` (Dashboard / Cases). The active item is marked with `aria-current="page"` conditionally on an `activeNav` flag; the attribute is omitted entirely (not `="false"`) when inactive. Minimal by design (D-09) — no allocation / queue / auto-approval items. Self-contained in `includes/` for Phase 33 reuse.
- `do-next-list.njk` — a 6-column `govukTable` (producer, process, headline reason, severity tag, assignee, open link). Severity tag and assignee sit in **separate** columns (D-02). The open link deep-links out via the pre-built `case.openHref`. An `govukInsetText` empty state renders when `doNext` is empty, and a grey `[No flags]` / `[No reason]` fallback covers a case with no signals. Rows built with the `.push()` pattern.
- `workload-panel.njk` — a 3-column `govukTable` (caseworker, open cases, flagged), one row per `caseworkers` entry, with `numComma` applied to both counts. Load counts are allocation state, kept visually distinct from review/risk status (D-02).

All new copy is bracketed placeholder tokens (`[Casework]`, `[Dashboard]`, `[Cases]`, `[Do this next]`, `[Producer]`, `[Caseworker workload]`, etc.) — no invented copy. None of the three files imports from CoC / allocation modules, references any `coc-` / `mvp-coc-` / `mr3-` session key, or uses `{% extends %}` / `{% block %}` / `{% from %}`.

## Task Commits

1. **Task 1: casework-shell.njk** — `1b80496` (feat)
2. **Task 2: do-next-list.njk + workload-panel.njk** — `ac23e08` (feat)

**Plan metadata:** committed with this SUMMARY (docs)

## Files Created/Modified

- `app/views/v3/caseworking/casework/includes/casework-shell.njk` — casework header + Dashboard/Cases sub-nav with conditional active state
- `app/views/v3/caseworking/casework/includes/do-next-list.njk` — shared top-5 do-next 6-column table with empty state
- `app/views/v3/caseworking/casework/includes/workload-panel.njk` — per-caseworker workload 3-column table

## Decisions Made

- **Consumed the real builder shape, not the plan's idealised one.** The plan's `<interfaces>` and `<action>` describe the do-next item as `{ signals[0].title, signals[0].tag, orgId }`, but the Wave 1 `getDashboardData()` (Plan 31-01) pre-flattens each item to `{ orgName, process, processLabel, headlineReason, tag: {label, tagClass}|null, severity, assigneeName, openHref }`. The includes therefore read `case.headlineReason`, `case.tag`, and `case.openHref` directly. Rendering against the plan's idealised shape would have produced blank cells against the live route data. See Deviations.
- **Post-restructure URL path.** Nav links target `/{{ version }}/caseworking/casework/{dashboard,cases}` and the open link uses the builder's `case.openHref` (`/v3/caseworking/org-single-view-poc?org=<orgId>`) — matching the live Wave 1 routes and the plan's own `key_links` field, not the plan prose's pre-restructure `/{{ version }}/casework/...`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Consumed the flattened builder shape instead of the plan's idealised `signals[0].*` shape**
- **Found during:** Task 2 (do-next-list.njk)
- **Issue:** The plan's interface contract describes `case.signals[0].title` / `case.signals[0].tag` / `case.orgId`, but the actual Wave 1 builder (`getDashboardData()`, app/routes/v3/casework.js) emits pre-flattened fields: `headlineReason`, `tag` (= `signals[0].tag`), and a fully-built `openHref` string. Reading `case.signals[0].*` would render empty cells because those nested fields don't exist on the enriched do-next item.
- **Fix:** Read `case.headlineReason` (with `[No reason]` fallback), `case.tag` (with a grey `[No flags]` fallback when null), and `case.openHref` directly.
- **Files modified:** app/views/v3/caseworking/casework/includes/do-next-list.njk
- **Verification:** Render-tested the include against the real builder's doNext shape (5 red packaging items + an empty case + an empty list); all 5 open links, the severity tag, the separate assignee cell, the empty state, and both fallbacks render correctly.
- **Committed in:** `ac23e08` (Task 2 commit)

**2. [Rule 3 - Blocking] Used the post-restructure `caseworking/casework/` URL path for the nav links**
- **Found during:** Task 1 (casework-shell.njk)
- **Issue:** The plan's Task 1 `<action>` prose says link to `/{{ version }}/casework/dashboard`, but the repo restructure moved the module to `/v3/caseworking/casework/...` and the Wave 1 routes register `/caseworking/casework/{dashboard,cases}` (confirmed in 31-01-SUMMARY and the plan's own `key_links` field). The prose path predates the restructure.
- **Fix:** Nav links target `/{{ version }}/caseworking/casework/dashboard` and `/{{ version }}/caseworking/casework/cases`.
- **Files modified:** app/views/v3/caseworking/casework/includes/casework-shell.njk
- **Verification:** Asserted the rendered hrefs match the live registered routes; the plan's `key_links` pattern `casework/dashboard` is satisfied.
- **Committed in:** `1b80496` (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (2 blocking — both data/path reconciliations to the live Wave 1 output).
**Impact on plan:** Both reconciliations are necessary for the includes to render against real route data. The plan's must_haves and key_links are all satisfied (separate severity/assignee columns, org-single-view-poc deep-link, 6-column do-next table, per-caseworker workload table, two-item nav with active marking, all-placeholder copy). No scope creep.

## Issues Encountered

- `nunjucks` is not a top-level dependency — it lives under `node_modules/govuk-prototype-kit/node_modules/nunjucks`. Render tests required the GOV.UK macro search paths and a host template importing `govukTable` / `govukTag` / `govukInsetText` (Prototype Kit makes those global at runtime). Resolved by configuring the bundled nunjucks with the govuk-frontend dist paths.

## Known Stubs

The three includes are not yet wired into a parent page — `dashboard.njk` and `dashboard--charts.njk` (Wave 2 plans 31-03 / 31-04) and `cases.njk` (31-05) are the templates that will `{% include %}` them below their headline blocks. This is by design: Plan 31-02 delivers the shared includes standalone so the variant pages cannot drift. All copy is intentionally bracketed-placeholder per CLAUDE.md (the content designer fills these later). Not a blocking stub.

## Next Phase Readiness

- The three shared includes are ready for Plans 31-03 (Variant A cards), 31-04 (Variant B doughnut), and 31-05 (filtered case list) to include below their respective headline blocks.
- `casework-shell.njk` is self-contained for Phase 33's caseworker queue to reuse (D-09).
- No blockers.

## Self-Check: PASSED

- FOUND: app/views/v3/caseworking/casework/includes/casework-shell.njk
- FOUND: app/views/v3/caseworking/casework/includes/do-next-list.njk
- FOUND: app/views/v3/caseworking/casework/includes/workload-panel.njk
- FOUND commit: 1b80496 (Task 1)
- FOUND commit: ac23e08 (Task 2)
- OK: no files created under the old app/views/v3/casework/ path

---
*Phase: 31-team-lead-dashboard*
*Completed: 2026-06-18*
