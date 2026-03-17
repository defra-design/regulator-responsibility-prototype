---
gsd_state_version: 1.0
milestone: v2.0
milestone_name: Certificate of Compliance
status: completed
stopped_at: Phase 16 context gathered
last_updated: "2026-03-17T08:27:25.719Z"
last_activity: 2026-03-16 — Completed 15-02 coc-utils obligation calculator
progress:
  total_phases: 21
  completed_phases: 15
  total_plans: 31
  completed_plans: 31
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-03-16)

**Core value:** Regulators can see everything they need to do, in priority order, and complete tasks with fewer clicks
**Current focus:** v2.0 Certificate of Compliance — Phase 15 executing

## Current Position

Phase: 15 of 19 (Data Foundation and v3 Scaffold) -- COMPLETE
Plan: 2 of 2 complete
Status: Phase complete
Last activity: 2026-03-16 — Completed 15-02 coc-utils obligation calculator

## Performance Metrics

**Velocity (v1.0):**
- Total plans completed: 13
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

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- [v2.0]: CoC lives in v3 folder, separate from v2 case management
- [v2.0]: Two-status model (submission + obligation) — never collapse into single status
- [v2.0]: Portfolio dashboard entry point, not task queue (cohort review, not case-by-case)
- [v2.0]: Per-material obligation breakdown — no flat totals (Reg BR8 prohibits cross-material substitution)
- [v2.0]: Reuse prn-obligations.js, companies-house.js, person-validator.js from v2
- [15-01]: Embedded pre-calculated obligation tonnes — no target lookup table for 2024
- [15-01]: Non-submission orgs include obligationTonnes with acquiredTonnes: 0
- [15-02]: Pure function utility — obligation status derived at read time, never stored in JSON
- [15-02]: Late submissions excluded from auto-approve (require manual review)

### Roadmap Evolution

- v1.0: 6 phases (Foundation, Dashboard, Org View, Task Actions, Allocation, RBAC) — all complete
- v1.1: 4 phases (API Client, Validation Logic, Route Integration + UI, Integration Fixes) — all complete
- v1.2: 4 phases (Data Foundation, Pipeline + Dashboard, Org Obligations, Chase Actions) — all complete
- v2.0: 6 phases (Data Foundation + v3 Scaffold, Portfolio Dashboard, Review Page, Actions, Non-submission, Notes + Email)

### Pending Todos

1. Explore organisation-level allocation model (ui)
2. Improve task grouping and priority visual design in org submissions view (ui)
3. Redesign index page with journey-based navigation and experiment labelling (ui)
4. Add organisation comments and progress tracking for CoC workflow (ui)
5. Add email organisation flow for obligations guidance and reminders (ui)

### Blockers/Concerns

None

## Session Continuity

Last session: 2026-03-17T08:27:25.716Z
Stopped at: Phase 16 context gathered
Resume file: .planning/phases/16-certificate-list-and-filtering/16-CONTEXT.md
