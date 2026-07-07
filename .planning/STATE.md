---
gsd_state_version: 1.0
milestone: v4.0
milestone_name: Unified casework workflow
status: completed
stopped_at: Phase 33 complete — verified passed (6/6 must-haves)
last_updated: "2026-07-07T14:08:51.883Z"
last_activity: 2026-07-07
progress:
  total_phases: 7
  completed_phases: 5
  total_plans: 14
  completed_plans: 14
  percent: 71
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-06-15)

**Core value:** Regulators can see everything they need to do, in priority order, and complete tasks with fewer clicks
**Current focus:** Phase 33 — cross-process-caseworker-work-queue

## Current Position

Phase: 33 (cross-process-caseworker-work-queue) — COMPLETE
Plan: 3 of 3
Status: All plans complete
Last activity: 2026-07-07

Progress: [██████████] 100%

## Performance Metrics

**Velocity (v1.0):**

- Total plans completed: 22
- Average duration: 2.7min
- Total execution time: 0.55 hours

**v1.1 Execution:**

| Phase | Plan | Duration | Tasks | Files |
|-------|------|----------|-------|-------|
| 07 | 01 | 3min | 2 | 5 |
| 07 | 02 | 1min | 2 | 1 |
| 10 | 01 | 2min | 2 | 2 |
| 08 | 00 | 2min | 1 | 1 |
| 08 | 01 | 2min | 2 | 1 |
| 09 | 01 | 3min | 2 | 2 |
| 09 | 02 | 4min | 2 | 2 |

**v1.2 Execution:**

| Phase | Plan | Duration | Tasks | Files |
|-------|------|----------|-------|-------|
| 11 | 01 | 2min | 2 | 2 |
| 11 | 02 | 3min | 2 | 2 |
| 12 | 01 | 2min | 2 | 2 |
| 12 | 02 | 2min | 2 | 2 |
| 12 | 03 | 2min | 2 | 2 |
| 13 | 01 | 3min | 2 | 2 |
| 13 | 02 | 2min | 2 | 3 |
| 14 | 01 | 3min | 2 | 5 |
| 14 | 02 | 3min | 2 | 4 |

**v2.0 Execution:**

| Phase | Plan | Duration | Tasks | Files |
|-------|------|----------|-------|-------|
| 15 | 01 | 2min | 1 | 1 |
| 15 | 02 | 2min | 1 | 2 |
| 16 | 01 | 3min | 2 | 4 |
| 16 | 02 | 3min | 2 | 4 |
| 17 | 01 | 3min | 2 | 2 |
| 17 | 02 | 5min | 2 | 4 |
| 18 | 01 | 3min | 2 | 2 |
| 18 | 02 | 2min | 2 | 3 |
| 19 | 01 | 3min | 2 | 5 |
| 19 | 02 | 4min | 2 | 5 |
| 20 | 01 | 2min | 2 | 2 |
| 20 | 02 | 1min | 2 | 3 |
| 21 | 01 | 4min | 2 | 8 |
| 21 | 02 | 3min | 2 | 5 |
| 21 | 03 | 2min | 1 | 1 |

**v3.0 Execution:**

| Phase | Plan | Duration | Tasks | Files |
|-------|------|----------|-------|-------|
| 23 | 02 | 3min | 2 | 2 |
| 24 | 01 | 4min | 2 | 3 |
| 24 | 02 | 1min | 1 | 1 |
| 26 | 02 | 2min | 2 | 3 |
| 27 | 01 | 2min | 2 | 6 |
| 27 | 02 | 1min | 1 | 4 |
| 28 | 03 | 15min | 2 | 3 |
| Phase 30 P01 | 4min | 1 tasks | 2 files |
| Phase 30 P02 | 5min | 2 tasks | 1 files |
| Phase 30 P03 | 2min | 1 tasks | 1 files |
| Phase 31 P01 | 6min | 2 tasks | 1 files |
| Phase 31 P02 | 5min | 2 tasks | 3 files |
| Phase 31 P03 | 4min | 2 tasks | 2 files |
| Phase 31 P31-04 | 9 | 2 tasks | 5 files |
| Phase 31 P31-05 | 4min | 1 tasks | 1 files |
| Phase 32-allocation P01 | 10min | 2 tasks | 3 files |
| Phase 33 P01 | 5min | 2 tasks | 2 files |
| Phase 33 P33-02 | 10min | 2 tasks | 1 files |
| Phase 33 P33-03 | 6min | 2 tasks | 1 files |

## Accumulated Context

### Decisions

See PROJECT.md Key Decisions table for full log.
v2.0 decisions archived to `.planning/milestones/v2.0-ROADMAP.md`.

- [Phase 27]: Duplicated enrichCertificates into m2-notifications.js for self-containment
- [Phase 28]: Reused MVP accept/cancel action routes for prototype simplicity
- [v4.0 roadmap]: 7 isolated phases (29-35), dependency-ordered: scaffold → pipeline → dashboard → allocation → queue → auto-approval → wiring
- [v4.0 roadmap]: Built as a fourth isolated module (`routes/v3/casework.js`, `views/v3/casework/`, `data/casework-poc.json`, `cw-*` session keys); deep-links out, never imports from CoC main/allocation
- [v4.0 roadmap]: Differentiators IN scope — spot-check sampling (AUTO-03), workload-balance signal (DASH-06), bulk-assign a tranche (ALLOC-04); dashboard built in BOTH variants (DASH-05); "Start next" pull button DEFERRED
- [Phase 30]: casework-poc.json wrapper resolved to { producers: [...] }; engine iterates the array
- [Phase 30]: CH mismatch encoded as a synchronous chMatch boolean per person (D-05), not a live async CH call
- [Phase 30]: casework-poc.json built via committed deterministic generator (scripts/gen-casework-poc.js); exactly 30 clean / 10 flagged (75/25), all 8 signal types fire
- [Phase ?]: [Phase 30-02]: casework-engine.js copies the org-single-view-poc signal engine (not imported) and runs it live over all 40 producers; verdicts never pre-baked
- [Phase ?]: [Phase 30-02]: case units keyed <process>-<orgId>-<period>, signals collapsed to one item; split 149 auto / 11 flagged; flagged cases marked teamLeadBound
- [Phase ?]: [Phase 30-02]: all thresholds in one provisional THRESHOLDS config the engine reads from; CH mismatch read synchronously via chMatch===false
- [Phase 30-03]: dev-only ?debug=cases branch on GET /casework returns { cases, split, thresholds } as JSON via res.json (data, not HTML); persona stubs stay bare when the param is absent (D-10)
- [Phase 30-03]: no new cw- SESSION_KEYS added — the debug dump is stateless and thresholds live in the lib (runtime override deferred); cw-persona remains the single key
- [Phase 31-01]: added SESSION_KEYS.CASEWORKER_ASSIGNMENTS ('cw-caseworker-assignments') as the Phase 32 allocation hand-off key; MOCK_CASEWORKERS roster (Sarah Sheridan/James Okafor/Priya Nair) seeded round-robin 4/4/3 across the 11 flagged cases
- [Phase 31-01]: two dashboard variants share one getDashboardData() builder (only the headline include differs, D-06); default landing = numeric cards + per-process table (/dashboard), doughnut/chart on /dashboard--charts (D-05)
- [Phase 31-01]: getCasesData() filters buildAllCases() by ?process=/?severity=/?split= with strict equality; assigneeName kept separate from review/risk status (D-02); all figures engine-sourced, no hard-coded counts
- [Phase 31-02]: three shared dashboard includes (casework-shell, do-next-list, workload-panel) under app/views/v3/caseworking/casework/includes/; standalone so both variants {% include %} them and cannot drift (D-06); pure includes, .push() rows, all-placeholder copy
- [Phase 31-02]: includes consume the FLATTENED getDashboardData() shape (case.headlineReason / case.tag / case.openHref), not the plan's idealised case.signals[0].* — the Wave 1 builder pre-flattens these; nav/open hrefs use the post-restructure /v3/caseworking/casework path
- [Phase ?]: Phase 31-03: Variant A dashboard uses the post-restructure /v3/caseworking/casework/... URL path for the variant toggle and drill-downs (matching live Wave 1 routes + casework-shell), not the plan prose's pre-restructure /v3/casework/... path
- [Phase ?]: Phase 31-03: per-process table labels are bracketed placeholder tokens via a template-side lookup (CLAUDE.md placeholder rule); only flaggedCount/drillDownHref come from the route
- [Phase ?]: 31-04: Variant B doughnut reuses the existing app-full-doughnut JS contract — no new chart library or JS
- [Phase ?]: 31-04: _casework.scss scoped under .casework; added a .casework wrapper to both dashboard pages so the scoped stat-card styles apply (v3 layout body class is 'v3')
- [Phase ?]: Phase 31-05: cases.njk filtered case list — every dashboard figure drills in via ?process=/?severity=/?split=; 6-column govukTable with separate severity/assignee columns (D-02); each row deep-links OUT to org-single-view-poc via case.openHref (D-04); 25-cap + truncation hint + active-filter summary + empty state
- [Phase ?]: Phase 31-05: consumed the FLATTENED getCasesData() shape (case.headlineReason/case.tag/case.openHref/case.process), not the plan's idealised case.signals[0].* — same Wave 1 reconciliation as 31-02; auto-approvable (tag null) rows render a green [Auto-approved] tag
- [Phase ?]: Phase 32-01
- [Phase 33]: casework-queue.js implements seven exports per PLAN spec (added filterByProcess + buildQueue beyond PATTERNS' five); TASK_LABELS/REVIEW_SECTION are module-level maps in the lib; approved-person maps to plural approved-persons
- [Phase 33]: getQueueData composes casework-queue.buildQueue/filterByProcess (no inline reimpl); ?process= whitelisted vs PROCESS_META keys, rows carry taskLabel + same-origin reviewHref/openHref
- [Phase 33]: ?view=caseworker redirects to /caseworking/casework/queue (single caseworker entry); mark-actioned is a demo STUB (D-11, whitelist ?case= via filterKnownKeys, drop+flash, version-prefixed redirect) — real deep-link round-trip deferred to Phase 35
- [Phase 33-03]: caseworker.njk renders a raw <table data-module="moj-sortable-table"> (not govukTable — needs aria-sort/data-sort-value), one module, no batch select; Producer/Process/Task type/Severity/Assigned to/Open/Review columns; severity the only colour-coded column (1/0/-1 sort, aria-sort=descending default), [Auto-approved] green fallback; Open+Review carry org-named govuk-visually-hidden; .app-empty-state empty + govukNotificationBanner just-actioned states; all copy bracketed
- [Phase 33-03]: caseworker queue is its own minimal-header entry (caption+H1, no back link, no team-lead dashboard/cases nav) — RESEARCH Open Question 1

### Roadmap Evolution

- v1.0: 7 phases (1-6, 10) — shipped 2026-02-25
- v1.1: 3 phases (7-9) — shipped 2026-03-01
- v1.2: 4 phases (11-14) — shipped 2026-03-16
- v2.0: 7 phases (15-21) — shipped 2026-03-19
- v3.0: 6 phases (22-24, 26-28) — shipped 2026-05-19 (Phase 25 dropped)
- v4.0: 7 phases (29-35) — roadmap created 2026-06-15, all 28 requirements mapped

### Open Design Questions (flagged for planning)

- Phase 31 (dashboard): both visual variants built (DASH-05 decided) — confirm primary for research
- Phase 34 (auto-approval): spot-check model — system-surfaced sample vs team-lead-triggered vs log-only; confirm appetite before detailing
- Phase 30 (pipeline): confirm cross-process case-record field availability across submissions.json, certificates.json, org-single-view-poc.json before building views

### Blockers/Concerns

None

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 260320-irb | Remove query concept from v3 CoC - tags, email workflow, activity log, action pages | 2026-03-20 | 5e60d35 | [260320-irb-remove-query-concept-from-v3-coc-tags-em](./quick/260320-irb-remove-query-concept-from-v3-coc-tags-em/) |
| 260324-ntq | Post-deadline time machine toggle — deadline banner, conditional actions, CSV export | 2026-03-24 | ce84ad9 | [260324-ntq-post-deadline-time-machine-toggle-past-3](./quick/260324-ntq-post-deadline-time-machine-toggle-past-3/) |
| 260324-v0x | Move ~277 not-submitted certs to awaiting review on advance-deadline | 2026-03-24 | 808d223 | [260324-v0x-move-most-not-submitted-items-to-awaitin](./quick/260324-v0x-move-most-not-submitted-items-to-awaitin/) |
| 260402-tmc | Build 3 copy/download variants for submissions table — per-row copy, multi-select CSV, multi-select clipboard | 2026-04-02 | 20f1310 | [260402-tmc-build-3-copy-download-variants-for-submi](./quick/260402-tmc-build-3-copy-download-variants-for-submi/) |
| 260409-f0a | Add producer organisation view interstitial with search, details, and 7-year compliance history | 2026-04-09 | 80a3a2f | [260409-f0a-add-producer-organisation-view-interstit](./quick/260409-f0a-add-producer-organisation-view-interstit/) |

## Session Continuity

Last session: 2026-07-07T14:08:51.880Z
Stopped at: Phase 33 complete — verified passed (6/6 must-haves)
Resume file: .planning/phases/33-cross-process-caseworker-work-queue/33-VERIFICATION.md

## Operator Next Steps

- Phase 31 Plans 01–02 complete (route/data foundation + the three shared dashboard includes). Execute remaining Wave 2 plans 31-03..31-05 (dashboard Variant A cards, Variant B doughnut, filtered case list view) — each {% include %}s the shell/do-next/workload includes this plan added below its headline block.
