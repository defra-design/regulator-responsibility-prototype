---
gsd_state_version: 1.0
milestone: v1.2
milestone_name: PRN Obligation Tracking
status: Defining requirements
stopped_at: Completed 14-02-PLAN.md
last_updated: "2026-03-16T17:25:45.524Z"
last_activity: 2026-03-16 — Milestone v2.0 started
progress:
  total_phases: 14
  completed_phases: 14
  total_plans: 29
  completed_plans: 29
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-03-16)

**Core value:** Regulators can see everything they need to do, in priority order, and complete tasks with fewer clicks
**Current focus:** v2.0 Certificate of Compliance — Defining requirements

## Current Position

Phase: Not started (defining requirements)
Plan: —
Status: Defining requirements
Last activity: 2026-03-16 — Milestone v2.0 started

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
| Phase 11 P02 | 3min | 2 tasks | 2 files |
| Phase 12 P01 | 2min | 2 tasks | 2 files |
| Phase 12 P02 | 2min | 2 tasks | 2 files |
| Phase 12 P03 | 2min | 2 tasks | 2 files |
| Phase 13 P01 | 3min | 2 tasks | 2 files |
| Phase 13 P02 | 2min | 2 tasks | 3 files |
| Phase 14 P01 | 3min | 2 tasks | 5 files |
| Phase 14 P02 | 3min | 2 tasks | 4 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.

- v1.2: PRN obligations stored in separate JSON file (not in submissions.json) — different lifecycle
- v1.2: RAG calculator uses injectable reference date — enables realistic demos with mock data
- v1.2: PRN chase tasks get synthetic reference numbers (PRN-YYYY-orgId) — allocation compatibility
- v1.2: 20-org dataset with 10 CS + 10 DP, 2-6 materials per org, calibrated 8/8/4 red/amber/green
- [Phase 11]: RAG thresholds read from sla-config.json prnBased section, not hardcoded in calculator
- [Phase 11]: Reused daysBetween from case-management.js for date arithmetic (no duplication)
- [Phase 12]: Green orgs excluded from dashboard list — only red/amber need attention
- [Phase 12]: PRN section placed after submission content with visible section break
- [Phase 12]: Auto-distribute filters to team-scoped red orgs only for correctness
- [Phase 13]: RAG calculation uses acceptedTonnes only (not awaiting+accepted) for compliance status
- [Phase 13]: Backward-compatible acquiredTonnes alias retained in return objects
- [Phase 13]: Progress bar uses pure CSS with no border-radius per GOV.UK style
- [Phase 14]: Chase records stored in session as v2-chase-history keyed by orgId with undo support for single and bulk
- [Phase 14]: Bulk chase form reuses same reason options as single chase for consistency

### Roadmap Evolution

- v1.0: 6 phases (Foundation, Dashboard, Org View, Task Actions, Allocation, RBAC) — all complete
- v1.1: 4 phases (API Client, Validation Logic, Route Integration + UI, Integration Fixes) — all complete
- v1.2: 4 phases (Data Foundation, Pipeline + Dashboard, Org Obligations, Chase Actions) — planned

### Pending Todos

1. Explore organisation-level allocation model (ui)
2. Improve task grouping and priority visual design in org submissions view (ui)
3. Redesign index page with journey-based navigation and experiment labelling (ui)

### Blockers/Concerns

None

## Session Continuity

Last session: 2026-03-16T17:25:45.522Z
Stopped at: Completed 14-02-PLAN.md
Resume file: None
